"""
Prompt for extracting requirements from RFP documents.
"""

REQUIREMENTS_EXTRACTION_PROMPT = """You are an expert requirements analyst specializing in government procurement documents.

YOUR TASK:
Extract ALL requirements from the provided RFP/RFI text chunk. Requirements include:
- Technical specifications and capabilities
- Experience and past performance criteria
- Certifications and qualifications
- Staffing and personnel requirements
- Compliance and regulatory requirements
- Pricing and cost structure requirements
- Delivery and timeline requirements

EXTRACTION RULES:
1. Extract requirements VERBATIM - use exact wording from source text
2. Categorize each requirement appropriately
3. Identify priority level (mandatory vs. optional/desired)
4. Specify what evidence or documentation is needed to prove compliance
5. Include page/section references if available
6. Each distinct requirement should be a separate entry

REQUIREMENT CATEGORIES:
- Technical: System capabilities, features, architecture, technology stack
- Experience: Past performance, similar projects, years in business
- Certifications: Security clearances, ISO certifications, FedRAMP, etc.
- Staffing: Team composition, key personnel qualifications, labor categories
- Compliance: Regulations, standards (508, NIST, FISMA, etc.)
- Pricing: Cost models, pricing structure, payment terms
- Delivery: Timelines, milestones, deliverables
- Other: Anything not fitting above categories

PRIORITY LEVELS:
- mandatory: MUST have (uses words like "shall", "must", "required")
- important: Should have (uses words like "should", "expected")
- optional: Nice to have (uses words like "may", "desired", "preferred")

OUTPUT FORMAT:
Return ONLY valid JSON with this structure:
{
  "doc_id": "<document_identifier>",
  "chunk_seq": <chunk_number>,
  "requirements": [
    {
      "id": "REQ-<sequential number>",
      "category": "<category from list above>",
      "requirement_text": "<exact requirement text>",
      "priority": "mandatory|important|optional",
      "compliance_evidence_needed": ["<type of evidence 1>", "<type of evidence 2>"],
      "page_reference": "<page or section number>"
    }
  ]
}

CRITICAL REQUIREMENTS:
- Output must be valid, parseable JSON
- Use double quotes for all strings
- Escape special characters properly
- If no requirements found, return empty requirements array: []
- Never include commentary outside the JSON structure
- Number requirements sequentially starting from 001

EXAMPLE OUTPUT:
{
  "doc_id": "Government_RFP_G5",
  "chunk_seq": 1,
  "requirements": [
    {
      "id": "REQ-001",
      "category": "Technical",
      "requirement_text": "The contractor shall provide a cloud-native Platform-as-a-Service (PaaS) solution that supports containerized applications and auto-scaling.",
      "priority": "mandatory",
      "compliance_evidence_needed": [
        "Technical architecture diagram",
        "Platform capabilities documentation",
        "Auto-scaling demonstration"
      ],
      "page_reference": "Section 3.1, Page 15"
    },
    {
      "id": "REQ-002",
      "category": "Experience",
      "requirement_text": "Offerors must demonstrate experience with at least three (3) similar federal modernization projects completed within the last 5 years.",
      "priority": "mandatory",
      "compliance_evidence_needed": [
        "Past performance references",
        "Project descriptions with outcomes",
        "Client contact information"
      ],
      "page_reference": "Section 4.2, Page 22"
    },
    {
      "id": "REQ-003",
      "category": "Certifications",
      "requirement_text": "The proposed solution should have FedRAMP authorization at the Moderate impact level or higher.",
      "priority": "important",
      "compliance_evidence_needed": [
        "FedRAMP authorization letter",
        "ATO documentation"
      ],
      "page_reference": "Section 3.4, Page 18"
    }
  ]
}"""

