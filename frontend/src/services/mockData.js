export const MOCK_COMPLAINT_TEXT_SAMPLE = `QUALITY ASSURANCE COMPLAINT REPORT
Date: July 24, 2026
Origin: Metro Health Systems Quality Control Laboratory
Customer Name: Metro Health Systems - Central Hospital Pharmacy
Contact: Dr. Robert Vance (Director of Pharmacy)

PRODUCT & BATCH INFORMATION:
Product Name: Amoxicillin 500mg Capsules
Grade/Strength: 500mg USP Grade
Batch/Lot Number: LOT-B8942-01
Manufacturing Date: 15-Nov-2025
Expiration Date: 14-Nov-2027
Quantity Affected: 250 kg / 500 Unit Cartons

COMPLAINT DESCRIPTION:
During routine quality control dissolution testing of Amoxicillin 500mg Capsules (Lot B8942-01), the QC laboratory observed a statistically significant delay in active pharmaceutical ingredient (API) dissolution rate. The 45-minute dissolution yield averaged 68.4%, falling below the official USP monograph specification limit of Q ≥ 80%. Visual examination of capsule shells indicated slight embrittlement. No adverse patient events reported to date.

INITIAL RISK EVALUATION:
Severity: Critical (Out of Specification - Dissolution Rate Delay)
Priority: High (Requires Immediate Triage & Potential Batch Quarantine)
`;

export const MOCK_EXTRACTION_RESULT = {
  fields: {
    complaint_source: 'Metro Health Systems Quality Control Laboratory',
    customer_name: 'Metro Health Systems - Central Hospital Pharmacy',
    product_name: 'Amoxicillin 500mg Capsules',
    product_strength_grade: '500mg USP Grade',
    batch_number: 'LOT-B8942-01',
    manufacturing_date: '2025-11-15',
    expiry_date: '2027-11-14',
    quantity_affected: '250 kg / 500 Unit Cartons',
    complaint_type: 'Potency Variance / Dissolution Delay',
    complaint_date: '2026-07-24',
    detailed_description: 'During routine QC dissolution testing, observed delay in API dissolution rate (68.4% at 45 min vs USP Spec ≥ 80%). Capsule shell embrittlement noted.',
    initial_severity: 'Critical',
    priority: 'High',
  },
  confidenceScores: {
    complaint_source: 0.96,
    customer_name: 0.98,
    product_name: 0.95,
    product_strength_grade: 0.91,
    batch_number: 0.99,
    manufacturing_date: 0.94,
    expiry_date: 0.93,
    quantity_affected: 0.89,
    complaint_type: 0.97,
    complaint_date: 0.99,
    detailed_description: 0.96,
    initial_severity: 0.92,
    priority: 0.94,
  },
  overallConfidence: 0.95,
  severityReasoning: 'Critical severity assigned due to reported out-of-specification API dissolution rate (68.4% vs USP limit ≥ 80%), presenting a potential bioavailability deficit and therapeutic failure risk under 21 CFR Part 211.198 GxP requirements.',
  priorityReasoning: 'High priority recommended because Batch LOT-B8942-01 is in active clinical distribution and requires immediate inventory lockdown pending CAPA investigation.',
  missingFields: [],
  similarComplaints: [
    { id: 'CMP-2026-089', title: 'Capsule Shell Embrittlement - Amoxicillin 500mg', date: '2026-06-12', similarity: '94%' },
    { id: 'CMP-2026-044', title: 'Dissolution Delay in Lot B8940-02', date: '2026-04-03', similarity: '87%' },
  ],
};
