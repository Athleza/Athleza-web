"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { useI18n } from "@/components/providers/i18n-provider";
import { useAuth } from "@/hooks/use-auth";
import { triggerEmailAlertDispatch } from "@/lib/email/client";
import { MEMBER_FALLBACK_NAME } from "@/lib/site-config";
import { safeStorageImageUrl } from "@/lib/supabase/storage-url";

type ConnectionProfile = {
    display_name: string | null;
    avatar_url: string | null;
    city_name: string | null;
};

type ConnectionRequest = {
    id: string;
    sender_id: string;
    receiver_id?: string;
    status: "pending" | "accepted" | "declined";
    created_at: string;
    sender?: ConnectionProfile | null;
    receiver?: ConnectionProfile | null;
};

function attachProfiles(
    requests: ConnectionRequest[],
    profiles: Map<string, ConnectionProfile>
) {
    return requests.map((request) => ({
        ...request,
        sender: request.sender_id ? profiles.get(request.sender_id) ?? null : null,
        receiver: request.receiver_id ? profiles.get(request.receiver_id) ?? null : null,
    }));
}

export default function ConnectionsPage() {
    const router = useRouter();
    const { supabase, user, isAuthLoading } = useAuth();
    const { messages, details } = useI18n();
    const t = messages.connections;
    const cf = details.connectionsFull;
    const [sentRequests, setSentRequests] = useState<ConnectionRequest[]>([]);

    const [currentUserId, setCurrentUserId] = useState("");
    const [connections, setConnections] = useState<ConnectionRequest[]>([]);
    const [requests, setRequests] = useState<ConnectionRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [message, setMessage] = useState("");

    useEffect(() => {
        let ignore = false;

        async function loadRequests() {
            if (isAuthLoading) return;

            if (!user) {
                router.replace("/login");
                return;
            }

            const [
                { data, error },
                { data: sentData, error: sentError },
                { data: connectionsData, error: connectionsError },
            ] = await Promise.all([
                supabase
                    .from("connections")
                    .select("id, sender_id, receiver_id, status, created_at")
                    .eq("receiver_id", user.id)
                    .eq("status", "pending")
                    .order("created_at", { ascending: false }),
                supabase
                    .from("connections")
                    .select("id, sender_id, receiver_id, status, created_at")
                    .eq("sender_id", user.id)
                    .eq("status", "pending")
                    .order("created_at", { ascending: false }),
                supabase
                    .from("connections")
                    .select("id, sender_id, receiver_id, status, created_at")
                    .eq("status", "accepted")
                    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
                    .order("created_at", { ascending: false }),
            ]);

            if (ignore) return;

            setCurrentUserId(user.id);

            if (error) {
                setMessage("Connection requests could not be loaded. Please try again.");
                setIsLoading(false);
                return;
            }

            if (sentError) {
                setMessage("Sent connection requests could not be loaded. Please try again.");
                setIsLoading(false);
                return;
            }

            if (connectionsError) {
                setMessage("Connections could not be loaded. Please try again.");
                setIsLoading(false);
                return;
            }

            const connectionRows = [
                ...(data || []),
                ...(sentData || []),
                ...(connectionsData || []),
            ] as ConnectionRequest[];
            const profileIds = [...new Set(connectionRows.flatMap((request) => [
                request.sender_id,
                request.receiver_id,
            ]).filter((id): id is string => Boolean(id)))];
            const { data: profileData, error: profilesError } = profileIds.length
                ? await supabase
                    .from("public_profiles")
                    .select("id, display_name, avatar_url, city_name")
                    .in("id", profileIds)
                : { data: [], error: null };
            if (profilesError) {
                setMessage("Connection profiles could not be loaded. Please try again.");
                setIsLoading(false);
                return;
            }
            const profiles = new Map((profileData || []).map((profile) => [
                profile.id,
                profile as ConnectionProfile,
            ]));

            setRequests(attachProfiles((data || []) as ConnectionRequest[], profiles));
            setSentRequests(attachProfiles((sentData || []) as ConnectionRequest[], profiles));
            setConnections(attachProfiles((connectionsData || []) as ConnectionRequest[], profiles));
            setIsLoading(false);
        }

        void loadRequests();

        return () => {
            ignore = true;
        };
    }, [isAuthLoading, router, supabase, user]);

    async function updateRequest(
        requestId: string,
        newStatus: "accepted" | "declined"
    ) {
        setMessage("");

        const { error } = await supabase
            .from("connections")
            .update({
                status: newStatus,
            })
            .eq("id", requestId);

        if (error) {
            setMessage("The connection request could not be updated. Please try again.");
            return;
        }

        setRequests((current) =>
            current.filter((request) => request.id !== requestId)
        );
        if (newStatus === "accepted") {
            triggerEmailAlertDispatch();
        }
    }

    async function cancelSentRequest(requestId: string) {
        setMessage("");

        const { error } = await supabase
            .from("connections")
            .delete()
            .eq("id", requestId);

        if (error) {
            setMessage("The connection request could not be cancelled. Please try again.");
            return;
        }

        setSentRequests((current) =>
            current.filter((request) => request.id !== requestId)
        );
    }

    return (
        <main className="min-h-screen bg-transparent text-white">
            <section className="mx-auto max-w-4xl px-6 py-14">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.25em] text-lime-400">
                        {t.eyebrow}
                    </p>

                    <h1 className="mt-4 text-4xl font-bold">
                        {t.title}
                    </h1>

                    <p className="mt-3 text-slate-400">
                        {t.subtitle}
                    </p>
                </div>

                {message && (
                    <p className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
                        {message}
                    </p>
                )}

                {isLoading ? (
                    <p className="mt-10 text-slate-400">
                        {messages.common.loading}
                    </p>
                ) : requests.length === 0 ? (
                    <div className="mt-10 rounded-3xl border border-dashed border-white/10 p-10 text-center">
                        <h2 className="text-xl font-semibold">
                            {cf.noPending}
                        </h2>

                        <p className="mt-3 text-slate-500">
                            {cf.noPendingDesc}
                        </p>

                        <Link
                            href="/discover"
                            className="mt-6 inline-flex rounded-xl bg-lime-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-lime-300"
                        >
                            {t.discoverCta}
                        </Link>
                    </div>
                ) : (
                    <div className="mt-10 space-y-4">
                        {requests.map((request) => {
                            const name =
                                request.sender?.display_name || MEMBER_FALLBACK_NAME;

                            return (
                                <article
                                    key={request.id}
                                    className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-white/5 p-5 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800">
                                            {safeStorageImageUrl(request.sender?.avatar_url) ? (
                                                <Image
                                                    src={safeStorageImageUrl(request.sender?.avatar_url)!}
                                                    alt={name}
                                                    width={64}
                                                    height={64}
                                                    unoptimized
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <span className="text-xl font-bold text-lime-400">
                                                    {name.charAt(0).toUpperCase()}
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <h2 className="text-lg font-semibold">
                                                {name}
                                            </h2>

                                            {request.sender?.city_name && (
                                                <p className="mt-1 text-sm text-slate-400">
                                                    📍 {request.sender.city_name}
                                                </p>
                                            )}

                                            <Link
                                                href={`/players/${request.sender_id}`}
                                                className="mt-2 inline-block text-sm font-medium text-lime-400 hover:text-lime-300"
                                            >
                                                {t.viewProfile}
                                            </Link>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 sm:flex">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateRequest(request.id, "declined")
                                            }
                                            className="rounded-xl border border-white/10 px-5 py-3 font-medium text-slate-300 transition hover:bg-white/5"
                                        >
                                            {t.decline}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateRequest(request.id, "accepted")
                                            }
                                            className="rounded-xl bg-lime-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-lime-300"
                                        >
                                            {t.accept}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
                <div className="mt-14">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                        {cf.sentEyebrow}
                    </p>

                    <h2 className="mt-2 text-2xl font-semibold">
                        {cf.sentTitle}
                    </h2>

                    <p className="mt-2 text-sm text-slate-400">
                        {cf.sentSubtitle}
                    </p>

                    {sentRequests.length === 0 ? (
                        <div className="mt-6 rounded-3xl border border-dashed border-white/10 p-8 text-center">
                            <h3 className="text-lg font-semibold">
                                {cf.noSent}
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                {cf.noSentDesc}
                            </p>
                        </div>
                    ) : (
                        <div className="mt-6 space-y-4">
                            {sentRequests.map((request) => {
                                const name =
                                    request.receiver?.display_name ||
                                    MEMBER_FALLBACK_NAME;

                                return (
                                    <article
                                        key={request.id}
                                        className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-white/5 p-5 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800">
                                                {safeStorageImageUrl(request.receiver?.avatar_url) ? (
                                                    <Image
                                                        src={safeStorageImageUrl(request.receiver?.avatar_url)!}
                                                        alt={name}
                                                        width={64}
                                                        height={64}
                                                        unoptimized
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="text-xl font-bold text-lime-400">
                                                        {name.charAt(0).toUpperCase()}
                                                    </span>
                                                )}
                                            </div>

                                            <div>
                                                <h3 className="text-lg font-semibold">
                                                    {name}
                                                </h3>

                                                {request.receiver?.city_name && (
                                                    <p className="mt-1 text-sm text-slate-400">
                                                        📍 {request.receiver.city_name}
                                                    </p>
                                                )}

                                                {request.receiver_id && (
                                                    <Link
                                                        href={`/players/${request.receiver_id}`}
                                                        className="mt-2 inline-block text-sm font-medium text-lime-400 hover:text-lime-300"
                                                    >
                                                        {t.viewProfile}
                                                    </Link>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm font-medium text-amber-300">
                                                {messages.discover.pending}
                                            </span>

                                            <button
                                                type="button"
                                                onClick={() => cancelSentRequest(request.id)}
                                                className="rounded-xl border border-red-400/20 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-400/10"
                                            >
                                                {cf.cancelRequest}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                    <div className="mt-14">
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                            {cf.networkEyebrow}
                        </p>

                        <h2 className="mt-2 text-2xl font-semibold">
                            {cf.myConnections}
                        </h2>

                        <p className="mt-2 text-sm text-slate-400">
                            {cf.myConnectionsDesc}
                        </p>

                        {connections.length === 0 ? (
                            <div className="mt-6 rounded-3xl border border-dashed border-white/10 p-8 text-center">
                                <h3 className="text-lg font-semibold">
                                    {cf.noConnections}
                                </h3>

                                <p className="mt-2 text-sm text-slate-500">
                                    {cf.noConnectionsDesc}
                                </p>
                            </div>
                        ) : (
                            <div className="mt-6 space-y-4">
                                {connections.map((connection) => {
                                    const isSender =
                                        connection.sender_id === currentUserId;

                                    const profile = isSender
                                        ? connection.receiver
                                        : connection.sender;

                                    const profileId = isSender
                                        ? connection.receiver_id
                                        : connection.sender_id;

                                    const name =
                                        profile?.display_name || MEMBER_FALLBACK_NAME;

                                    return (
                                        <article
                                            key={connection.id}
                                            className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-white/5 p-5 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-800">
                                                    {safeStorageImageUrl(profile?.avatar_url) ? (
                                                        <Image
                                                            src={safeStorageImageUrl(profile?.avatar_url)!}
                                                            alt={name}
                                                            width={64}
                                                            height={64}
                                                            unoptimized
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <span className="text-xl font-bold text-lime-400">
                                                            {name.charAt(0).toUpperCase()}
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <h3 className="text-lg font-semibold">
                                                        {name}
                                                    </h3>

                                                    {profile?.city_name && (
                                                        <p className="mt-1 text-sm text-slate-400">
                                                            📍 {profile.city_name}
                                                        </p>
                                                    )}

                                                    {profileId && (
                                                        <Link
                                                            href={`/players/${profileId}`}
                                                            className="mt-2 inline-block text-sm font-medium text-lime-400 hover:text-lime-300"
                                                        >
                                                            {t.viewProfile}
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>

                                            <span className="rounded-full border border-lime-400/20 bg-lime-400/10 px-4 py-2 text-sm font-medium text-lime-300">
                                                {cf.connectedBadge}
                                            </span>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </section>
        </main>
    );
}
