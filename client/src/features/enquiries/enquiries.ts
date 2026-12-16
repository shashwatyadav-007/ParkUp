import { callApi } from '../../services/api';
import { date, nothing, nullable, oneOf, record, text } from '../../services/decode';
import { type Page, pageOf } from '../facilities/facilities';

const TOPICS = ['CONTACT', 'OWNER', 'PLATFORM'] as const;
export type Topic = (typeof TOPICS)[number];

export interface EnquiryDetails {
  topic: Topic;
  name: string;
  email: string;
  phone?: string;
  message: string;
}
export interface Enquiry extends Omit<EnquiryDetails, 'phone'> {
  id: string;
  status: 'NEW' | 'CLOSED';
  phone: string | null;
  createdAt: Date;
}

export const sendEnquiry = (body: EnquiryDetails) =>
  callApi('/enquiries', nothing, { method: 'POST', body });

export function fetchNewEnquiries(signal: AbortSignal): Promise<Page<Enquiry>> {
  const enquiry = record<Enquiry>({
    id: text,
    topic: oneOf(TOPICS),
    status: oneOf(['NEW', 'CLOSED']),
    name: text,
    email: text,
    phone: nullable(text),
    message: text,
    createdAt: date,
  });
  return callApi('/admin/enquiries?status=NEW&limit=100', pageOf(enquiry), { signal });
}
export const closeEnquiry = (id: string) =>
  callApi(`/admin/enquiries/${id}`, nothing, { method: 'PATCH', body: { status: 'CLOSED' } });
