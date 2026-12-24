import { ApplicationData } from '../models/application';

export interface Answer { question: string; answer: string; detailLabel: string; detail: string; }

const amount = (value: string) => /^\s*\d[\d,. ]*$/.test(value)
  ? Number(value.replace(/[, ]/g, '')).toLocaleString('en-US')
  : value;

// Worded as they are asked on the booking form. A detail only counts when the answer was "Yes".
export const needsAssessment = (a: ApplicationData): Answer[] => [
  { question: 'Do you live with any disability?', answer: a.disability, detailLabel: 'Disability details', detail: a.disabilityDetails },
  { question: 'Have you ever been accommodated within the university before?', answer: a.accommodatedBefore, detailLabel: 'Accommodation period', detail: a.accommodationPeriod },
  { question: 'Are you sponsored by an organization recognized by the University and sponsorship includes accommodation?', answer: a.isSponsored, detailLabel: 'Name of the sponsor', detail: a.sponsor },
  { question: 'Do you receive HELB?', answer: a.receivesHelb, detailLabel: 'HELB amount per year', detail: amount(a.helbAmount ?? '') },
  { question: 'Have you ever benefitted from the university bursary before?', answer: a.receivedBursary, detailLabel: 'Amount awarded', detail: amount(a.bursaryAmount ?? '') },
  { question: "Have you ever benefitted from the university's work study program before?", answer: a.workStudyBenefitsBefore, detailLabel: 'Work study period', detail: a.workStudyPeriod },
  { question: 'Have you ever deferred studies on financial grounds?', answer: a.specialExamsOnFinancialGrounds, detailLabel: 'Period deferred', detail: a.specialExamPeriod },
];
