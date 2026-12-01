export interface ICreateBookingPayload {
  event_id: number;
  tickets_booked: number;
}

export interface IBooking extends ICreateBookingPayload {
  id: number;
  attendee_id: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}
