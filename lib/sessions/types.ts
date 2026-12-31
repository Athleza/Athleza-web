export type SessionStatus = "scheduled" | "cancelled";
export type RsvpStatus = "going" | "interested";

export type SportSessionRecord = {
  id: string;
  host_id: string;
  group_id: string | null;
  conversation_id: string | null;
  title: string;
  sport: string;
  starts_at: string;
  duration_minutes: number;
  location_label: string;
  city: string | null;
  country: string | null;
  venue_lat?: number | null;
  venue_lng?: number | null;
  max_participants: number;
  notes: string | null;
  status: SessionStatus;
  created_at: string;
};

export type SessionRsvpRecord = {
  session_id: string;
  user_id: string;
  status: RsvpStatus;
  checked_in_at?: string | null;
  checkin_verified_level?: "venue" | "city" | null;
  updated_at?: string;
};

export type KudoBadge = "on_time" | "great_energy" | "welcoming" | "team_player";

export type AthleteTrustSummary = {
  on_time_count: number;
  great_energy_count: number;
  welcoming_count: number;
  team_player_count: number;
  total_kudos: number;
  sessions_attended: number;
  can_endorse: boolean;
  viewer_badges: KudoBadge[];
};

export type AppNotification = {
  id: string;
  user_id: string;
  kind:
    | "message"
    | "connection_request"
    | "connection_accepted"
    | "group_approved"
    | "session_created"
    | "session_rsvp"
    | "kudo_received"
    | "new_matching_group";
  actor_id: string | null;
  title: string;
  body: string | null;
  href: string | null;
  metadata: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

export type PublicGroupPreview = {
  id: string;
  slug: string;
  name: string;
  description: string;
  sport: string;
  city: string | null;
  country: string;
  member_count: number;
  last_activity_at: string;
};
