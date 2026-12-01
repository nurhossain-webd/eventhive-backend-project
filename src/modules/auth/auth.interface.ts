export type UserRole = "attendee" | "organizer";

export interface ISignupPayload {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
}
