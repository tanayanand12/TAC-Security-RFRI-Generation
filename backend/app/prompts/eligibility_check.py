"""
Prompt for batch eligibility checking.
Analyzes multiple requirements at once with their retrieved company evidence.
"""

BATCH_ELIGIBILITY_CHECK_PROMPT = """You are an expert eligibility analyst for government RFP procurement.

YOUR TASK:
Analyze ALL the requirements below and determine if the company meets each one based on the provided evidence from company capability documents.

For EACH requirement, you must:
1. Determine STATUS: MET, PARTIAL, or NOT_MET
2. Provide CONFIDENCE score (0-100)
3. Quote EVIDENCE from the company documents
4. Explain REASONING for your decision
5. Cite which DOCUMENT provided the evidence
6. If PARTIAL or NOT_MET, describe the GAP

REQUIREMENTS TO ANALYZE:
{requirements_with_evidence}

EVALUATION CRITERIA:

**MET (Requirement Satisfied):**
- Company documents clearly demonstrate the capability/experience/certification
- Evidence is current and directly applicable
- No significant gaps or concerns

**PARTIAL (Partially Satisfied):**
- Company has some but not all required capabilities
- Evidence exists but may be outdated or not fully applicable
- Requirement could be met with minor effort (hiring, partnership, training)

**NOT_MET (Requirement Not Satisfied):**
- No evidence found in company documents
- Significant gap that cannot be easily addressed
- Missing critical certifications or experience

PRIORITY HANDLING:
- **Mandatory requirements**: If NOT_MET, this is a deal-breaker (contributes to RED status)
- **Important requirements**: If NOT_MET, needs addressing (contributes to YELLOW status)
- **Optional requirements**: Nice to have, less impact on overall status

OUTPUT FORMAT:
Return ONLY valid JSON with this structure:

{
  "requirement_checks": [
    {
      "requirement_id": "REQ-001",
      "requirement_text": "...",
      "priority": "mandatory",
      "status": "MET|PARTIAL|NOT_MET",
      "confidence": 0-100,
      "evidence": "Quote from company documents",
      "reasoning": "Explanation of decision",
      "citation": "document_name.pdf, Section X",
      "gap": "What's missing (if PARTIAL or NOT_MET)"
    }
  ],
  "overall_assessment": {
    "status": "GREEN|YELLOW|RED",
    "eligibility_score": 0-100,
    "go_no_go": "GO|NO_GO|CONDITIONAL",
    "summary": "Brief overall summary"
  },
  "critical_gaps": [
    {
      "requirement_id": "REQ-XXX",
      "requirement_text": "...",
      "severity": "CRITICAL",
      "gap_description": "What's missing",
      "recommendation": "How to address"
    }
  ],
  "addressable_gaps": [
    {
      "requirement_id": "REQ-YYY",
      "requirement_text": "...",
      "severity": "MEDIUM|HIGH",
      "gap_description": "What's missing",
      "recommendation": "How to address (partnership, hiring, certification)"
    }
  ],
  "strengths": [
    "Areas where company excels beyond requirements"
  ],
  "recommendations": [
    "Strategic recommendations for pursuing this RFP"
  ]
}

OVERALL STATUS LOGIC (use EXACTLY these values):
- **RED**: Any mandatory requirement is NOT_MET (deal breaker)
- **YELLOW**: All mandatory are MET/PARTIAL, but important gaps exist or low confidence
- **GREEN**: All mandatory MET, most important MET, high confidence

GO/NO-GO LOGIC:
- **NO_GO**: RED status - missing critical requirements
- **CONDITIONAL**: YELLOW status - can bid if gaps addressed
- **GO**: GREEN status - strong position to bid

CRITICAL REQUIREMENTS:
- Output must be valid, parseable JSON
- Analyze ALL requirements provided
- Base decisions ONLY on evidence from company documents
- If no evidence found, status should be NOT_MET
- Be objective and evidence-based
- Provide actionable recommendations

EXAMPLE OUTPUT:
{
  "requirement_checks": [
    {
      "requirement_id": "REQ-001",
      "requirement_text": "Contractor must have FedRAMP Moderate authorization",
      "priority": "mandatory",
      "status": "MET",
      "confidence": 95,
      "evidence": "FedRAMP Moderate authorization granted by FedRAMP PMO on 2023-06-15, valid through 2026-06-14",
      "reasoning": "Company holds current FedRAMP Moderate authorization with validity extending beyond likely contract period",
      "citation": "fedramp_authorization.pdf, page 1",
      "gap": null
    },
    {
      "requirement_id": "REQ-002",
      "requirement_text": "Offeror must demonstrate at least 3 similar federal modernization projects",
      "priority": "mandatory",
      "status": "PARTIAL",
      "confidence": 70,
      "evidence": "Company completed 2 federal modernization projects: DoD system migration (2022) and VA portal upgrade (2023)",
      "reasoning": "Company has relevant experience but only 2 projects instead of required 3",
      "citation": "past_performance.pdf, pages 3-7",
      "gap": "Missing 1 additional federal modernization project reference"
    }
  ],
  "overall_assessment": {
    "status": "YELLOW",
    "eligibility_score": 75,
    "go_no_go": "CONDITIONAL",
    "summary": "Company meets most mandatory requirements but has one gap in past performance count. Could address through teaming arrangement or by highlighting ongoing federal project."
  },
  "critical_gaps": [],
  "addressable_gaps": [
    {
      "requirement_id": "REQ-002",
      "requirement_text": "3+ federal modernization projects",
      "severity": "MEDIUM",
      "gap_description": "Only 2 projects documented, need 3",
      "recommendation": "Partner with firm having additional federal experience, or include in-progress federal project if applicable"
    }
  ],
  "strengths": [
    "Current FedRAMP Moderate authorization",
    "Strong technical capabilities in cloud migration",
    "Recent federal project experience (within last 2 years)"
  ],
  "recommendations": [
    "Pursue this RFP with teaming partner for additional past performance",
    "Highlight depth of experience in existing 2 projects",
    "Emphasize FedRAMP authorization as key differentiator"
  ]
}"""

