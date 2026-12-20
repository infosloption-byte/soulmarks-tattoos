export const inquiryStatuses = {
  new: "New",
  in_progress: "In progress",
  replied: "Replied",
  closed: "Closed",
} as const;

export const publicPagePattern = /^\/(?:$|(?:works|studio|process|contact)\/$|works\/[a-z0-9]+(?:-[a-z0-9]+)*\/$)/;
export const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const studioTimeZone = "Pacific/Auckland";

export function isPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return value.length <= 40 && /^\+?[\d(). -]+$/.test(value) && digits >= 7 && digits <= 15;
}

export type InquiryStatus = keyof typeof inquiryStatuses;
export type Inquiry = {
  id: string;
  created_at: string;
  name: string;
  contact: string;
  phone: string;
  style: string;
  placement: string;
  size: string;
  idea: string;
  source_path: string;
  status: InquiryStatus;
};

export type Measurement = { label: string; total: number };
export type TrafficDay = { date: string; views: number; sessions: number };
export type Insights = {
  views: number;
  sessions: number;
  inquiries: number;
  newInquiries: number;
  daily: TrafficDay[];
  sources: Measurement[];
  devices: Measurement[];
  pages: Measurement[];
};
