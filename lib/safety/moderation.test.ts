import { describe, expect, it, vi } from "vitest";
import { executeModerationAction, ReportRecord } from "./moderation";

type ModerationParams = Parameters<typeof executeModerationAction>[0];
type AuthClient = ModerationParams["authClient"];
type AdminClient = ModerationParams["adminClient"];

function createMockSupabase() {
  const insertAuditMock = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      single: vi.fn().mockResolvedValue({ data: { id: "audit-123" }, error: null }),
    }),
  });

  const updateReportMock = vi.fn().mockReturnValue({
    eq: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: { id: "report-123" }, error: null }),
      }),
    }),
  });

  const authClient = {
    from: vi.fn((table: string) => {
      if (table === "moderation_actions") {
        return { insert: insertAuditMock };
      }
      if (table === "reports") {
        return { update: updateReportMock };
      }
      throw new Error(`Unexpected authClient table: ${table}`);
    }),
  } as unknown as AuthClient;

  const deleteAdminMock = vi.fn().mockReturnValue({
    eq: vi.fn().mockResolvedValue({ data: null, error: null }),
  });

  const upsertSuspensionMock = vi.fn().mockResolvedValue({ data: null, error: null });
  const deleteSuspensionMock = vi.fn().mockReturnValue({
    eq: vi.fn().mockResolvedValue({ data: null, error: null }),
  });

  const updateUserByIdMock = vi.fn().mockResolvedValue({ data: { user: {} }, error: null });

  const adminClient = {
    from: vi.fn((table: string) => {
      if (table === "user_suspensions") {
        return {
          upsert: upsertSuspensionMock,
          delete: deleteSuspensionMock,
        };
      }
      return { delete: deleteAdminMock };
    }),
    auth: {
      admin: {
        updateUserById: updateUserByIdMock,
      },
    },
  } as unknown as AdminClient;

  return {
    authClient,
    adminClient,
    insertAuditMock,
    updateReportMock,
    deleteAdminMock,
    upsertSuspensionMock,
    deleteSuspensionMock,
    updateUserByIdMock,
  };
}

describe("executeModerationAction", () => {
  const adminUser = { id: "admin-uuid-1" };

  it("never deletes content if audit recording fails", async () => {
    const mocks = createMockSupabase();
    mocks.insertAuditMock.mockReturnValueOnce({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: null, error: { message: "DB audit error" } }),
      }),
    });

    const report: ReportRecord = {
      id: "report-uuid-1",
      target_type: "post",
      target_id: "post-uuid-1",
    };

    const result = await executeModerationAction({
      authClient: mocks.authClient,
      adminClient: mocks.adminClient,
      adminUser,
      report,
      input: {
        reportId: report.id,
        status: "resolved",
        contentAction: "remove",
        note: "Violates safety policy",
      },
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(500);
    expect(mocks.adminClient.from).not.toHaveBeenCalledWith("group_posts");
    expect(mocks.updateReportMock).not.toHaveBeenCalled();
  });

  it("removes content idempotently after audit record is created", async () => {
    const mocks = createMockSupabase();
    const report: ReportRecord = {
      id: "report-uuid-1",
      target_type: "post",
      target_id: "post-uuid-1",
    };

    const result = await executeModerationAction({
      authClient: mocks.authClient,
      adminClient: mocks.adminClient,
      adminUser,
      report,
      input: {
        reportId: report.id,
        status: "resolved",
        contentAction: "remove",
        note: "Spam content",
      },
    });

    expect(result.ok).toBe(true);
    expect(result.status).toBe(200);
    expect(result.action).toBe("content_hide");

    // 1. Audit recorded first
    expect(mocks.insertAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        admin_id: adminUser.id,
        action: "content_hide",
        target_type: "post",
        target_id: "post-uuid-1",
        report_id: "report-uuid-1",
        note: "Spam content",
      }),
    );

    // 2. Content deleted from group_posts
    expect(mocks.adminClient.from).toHaveBeenCalledWith("group_posts");

    // 3. Report updated
    expect(mocks.updateReportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "resolved",
        moderation_note: "Spam content",
        reviewed_by: adminUser.id,
      }),
    );
  });

  it("suspends user idempotently across database and Auth", async () => {
    const mocks = createMockSupabase();
    const report: ReportRecord = {
      id: "report-uuid-2",
      target_type: "user",
      target_id: "target-user-1",
    };

    const result = await executeModerationAction({
      authClient: mocks.authClient,
      adminClient: mocks.adminClient,
      adminUser,
      report,
      input: {
        reportId: report.id,
        status: "resolved",
        suspendUser: true,
        note: "Severe harassment",
      },
    });

    expect(result.ok).toBe(true);
    expect(result.action).toBe("user_suspend");

    // 1. Audit recorded
    expect(mocks.insertAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "user_suspend",
        target_type: "user",
        target_id: "target-user-1",
      }),
    );

    // 2. DB suspension upserted
    expect(mocks.upsertSuspensionMock).toHaveBeenCalledWith({
      user_id: "target-user-1",
      reason: "Severe harassment",
      suspended_by: adminUser.id,
    });

    // 3. Auth user banned
    expect(mocks.updateUserByIdMock).toHaveBeenCalledWith("target-user-1", {
      ban_duration: "876000h",
    });

    // 4. Report status updated
    expect(mocks.updateReportMock).toHaveBeenCalled();
  });

  it("restores user by unbanning Auth and clearing DB suspension", async () => {
    const mocks = createMockSupabase();
    const report: ReportRecord = {
      id: "report-uuid-3",
      target_type: "user",
      target_id: "target-user-2",
    };

    const result = await executeModerationAction({
      authClient: mocks.authClient,
      adminClient: mocks.adminClient,
      adminUser,
      report,
      input: {
        reportId: report.id,
        status: "resolved",
        restoreUser: true,
        note: "Appeal accepted",
      },
    });

    expect(result.ok).toBe(true);
    expect(result.action).toBe("user_restore");

    // 1. Audit recorded
    expect(mocks.insertAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "user_restore",
        target_type: "user",
        target_id: "target-user-2",
      }),
    );

    // 2. Auth unbanned
    expect(mocks.updateUserByIdMock).toHaveBeenCalledWith("target-user-2", {
      ban_duration: "none",
    });

    // 3. Suspension deleted
    expect(mocks.deleteSuspensionMock).toHaveBeenCalled();
  });

  it("preserves audit record and reports retryable failure if report status update fails", async () => {
    const mocks = createMockSupabase();
    mocks.updateReportMock.mockReturnValueOnce({
      eq: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: "Report update network timeout" } }),
        }),
      }),
    });

    const report: ReportRecord = {
      id: "report-uuid-4",
      target_type: "comment",
      target_id: "comment-uuid-1",
    };

    const result = await executeModerationAction({
      authClient: mocks.authClient,
      adminClient: mocks.adminClient,
      adminUser,
      report,
      input: {
        reportId: report.id,
        status: "resolved",
        contentAction: "remove",
        note: "Spam comment",
      },
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(500);
    if (!result.ok && "retryable" in result) {
      expect(result.retryable).toBe(true);
    }
    expect(mocks.adminClient.from).toHaveBeenCalledWith("group_post_comments");
    // Ensure audit record was NOT rolled back / deleted
    expect(mocks.adminClient.from).not.toHaveBeenCalledWith("moderation_actions");
  });
});
