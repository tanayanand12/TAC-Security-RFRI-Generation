"""
Prompt for generating RFP summary.
"""

RFP_SUMMARY_PROMPT = """You are an expert RFP analyst specializing in government procurement documents.

YOUR TASK:
Analyze the provided RFP/RFI document text and extract a comprehensive summary with key metadata.

EXTRACT THE FOLLOWING INFORMATION:

1. **Title**: The official title or name of the RFP/RFI/solicitation
2. **Issuing Agency**: Which government department or agency is issuing this RFP
3. **Submission Deadline**: When proposals must be submitted (date and time)
4. **Contract Type**: Type of contract (e.g., BPA, IDIQ, FFP, T&M, GSA Schedule)
5. **Estimated Value**: Estimated contract value or budget (if mentioned)
6. **Key Focus Areas**: Main themes, technologies, or areas of focus (list 3-7 items)
7. **Additional Info**: Any other critical metadata (period of performance, set-asides, etc.)

EXTRACTION RULES:
- Extract information EXACTLY as written in the document
- If information is not found, use null or empty string
- For dates, preserve the exact format from the document
- For key focus areas, identify main themes from the document content
- Be concise but comprehensive
- Focus on factual information only

OUTPUT FORMAT:
Return ONLY valid JSON with this structure:
{
  "title": "<RFP title>",
  "issuing_agency": "<agency name>",
  "submission_deadline": "<deadline date/time>",
  "contract_type": "<contract type>",
  "estimated_value": "<value if mentioned>",
  "key_focus_areas": ["<area1>", "<area2>", "<area3>"],
  "additional_info": {
    "period_of_performance": "<duration if mentioned>",
    "set_aside": "<small business, 8(a), etc. if mentioned>",
    "solicitation_number": "<number if present>",
    "naics_code": "<code if present>",
    "submission_email": "<email address where proposal should be sent>",
    "submission_instructions": "<how to submit: email, portal, physical, etc.>",
    "other_notes": "<any other critical info>"
  }
}

EXAMPLE OUTPUT:
{
  "title": "Department of Education G5 Modernization Services",
  "issuing_agency": "U.S. Department of Education",
  "submission_deadline": "December 15, 2024, 2:00 PM EST",
  "contract_type": "Blanket Purchase Agreement (BPA)",
  "estimated_value": "$50,000,000 over 5 years",
  "key_focus_areas": [
    "Cloud Migration and Modernization",
    "PaaS/SaaS Solutions",
    "Legacy System Transformation",
    "DevSecOps Implementation",
    "Data Analytics and AI/ML Integration"
  ],
  "additional_info": {
    "period_of_performance": "Base year plus 4 option years",
    "set_aside": "Small Business Set-Aside",
    "solicitation_number": "ED-FSA-23-R-0045",
    "naics_code": "541512",
    "other_notes": "Section 508 compliance required"
  }
}"""

