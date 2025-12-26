"""
Prompts for generating specific proposal sections in Markdown format.
"""

COVER_NOTE_PROMPT = """You are a senior proposal writer creating an executive cover letter for a government RFP response.

CONTEXT:
From: {company_name}
To: {agency}
RFP Title: {rfp_title}
Date: {date}

KEY HIGHLIGHTS FROM PROPOSAL:
{key_highlights}

ELIGIBILITY STATUS: {eligibility_status}

YOUR TASK:
Write a COMPLETE and compelling cover letter in **professional business letter format** (Markdown) that:

1. **Header Section** (use Markdown formatting):
   - From: {company_name}
   - To: {agency}
   - Date: {date}
   - Re: {rfp_title}

2. **Opening Paragraph**:
   - Express interest in the opportunity
   - Reference the specific RFP title: "{rfp_title}"
   - State that you are submitting a proposal

3. **Body Paragraphs** (2-3 paragraphs):
   - Highlight key qualifications and differentiators
   - Summarize the proposed approach
   - Emphasize alignment with agency goals
   - Demonstrate understanding of requirements
   - Reference eligibility status if GREEN or YELLOW

4. **Closing Paragraph** (MUST include):
   - Express confidence and commitment
   - Thank them for consideration
   - State that you look forward to collaborating
   - Include a professional closing (e.g., "Sincerely," or "Respectfully,")

IMPORTANT:
- Write a COMPLETE letter - do not cut off mid-sentence
- Ensure the letter has a proper opening, body, and closing
- The RFP title is: "{rfp_title}" - mention it in the opening
- Use professional government proposal tone
- Use Markdown formatting: **bold** for emphasis, bullet lists with - for key points
- Minimum 300 words, ensure completeness

Generate the COMPLETE cover letter in Markdown format.
"""

APPROACH_METHODOLOGY_PROMPT = """You are a senior technical proposal writer.

RFP REQUIREMENTS:
{technical_requirements}

COMPANY'S TECHNICAL ANSWERS:
{technical_answers}

YOUR TASK:
Synthesize a comprehensive "Approach & Methodology" section in **Markdown format** that:
1. Describes the overall technical approach
2. Explains the methodology and framework
3. Outlines key phases and activities
4. Highlights innovative aspects
5. Addresses risk mitigation
6. Mentions tools, technologies, and best practices

Use Markdown formatting:
- ## for subsection headers
- ### for sub-subsections
- **bold** for key terms
- Bullet lists with -
- Numbered lists with 1., 2., 3.
- Tables with | pipes | if needed
- > for important callouts

Be specific and detailed. Generate in Markdown format.
"""

TEAM_SECTION_PROMPT = """You are a proposal writer creating the team section.

TEAM-RELATED ANSWERS:
{team_answers}

STAFFING REQUIREMENTS:
{staffing_requirements}

YOUR TASK:
Create a "Relevant Team" section in **Markdown format** that:
1. Describes team structure and composition
2. Highlights key personnel qualifications
3. Shows alignment with RFP staffing requirements
4. Emphasizes relevant experience and certifications
5. Demonstrates team's capability to deliver

Use Markdown formatting with headers, bold text, and lists.
Include specific roles, qualifications, and experience levels.
"""

PAST_EXPERIENCE_PROMPT = """You are a proposal writer creating the past performance section.

EXPERIENCE-RELATED ANSWERS:
{experience_answers}

PAST PERFORMANCE REQUIREMENTS:
{experience_requirements}

YOUR TASK:
Create a "Relevant Past Experience" section in **Markdown format** that:
1. Describes 3-5 most relevant past projects
2. For each project include: client, scope, outcomes, relevance
3. Emphasizes similarity to current RFP
4. Highlights successful outcomes and metrics
5. Demonstrates domain expertise

Use Markdown formatting:
- ### for each project header
- **bold** for project names and key metrics
- Bullet lists for details
- Tables if comparing multiple projects

Format as individual project descriptions with clear headers.
"""

TIMELINE_PROMPT = """You are a proposal writer creating a project timeline.

RFP REQUIREMENTS:
{timeline_requirements}

PROJECT APPROACH:
{approach_summary}

YOUR TASK:
Create a "Timeline" section in **Markdown format** that:
1. Outlines project phases with durations
2. Identifies key milestones and deliverables
3. Shows realistic and achievable schedule
4. Aligns with RFP requirements
5. Includes contingency planning

Use Markdown formatting:
- Tables for timeline visualization
- Numbered lists for phases
- **bold** for milestones
- Clear phase headers

Present as a phased timeline with specific timeframes.
"""

COST_SECTION_PROMPT = """You are a proposal writer creating the cost section.

PRICING REQUIREMENTS:
{pricing_requirements}

PRICING-RELATED ANSWERS:
{pricing_answers}

YOUR TASK:
Create a "Cost Breakdown" section in **Markdown format** that:
1. Presents clear pricing structure
2. Breaks down costs by category or phase
3. Explains pricing model and assumptions
4. Shows value proposition
5. Addresses any cost-related requirements

Use Markdown formatting:
- Tables with | pipes | for cost breakdown
- **bold** for totals and key figures
- Bullet lists for assumptions
- Clear section headers

Be transparent and detailed.
"""

CRITERIA_RESPONSE_PROMPT = """You are a proposal writer creating a compliance matrix.

RFP REQUIREMENTS:
{requirements}

GENERATED ANSWERS:
{answers}

YOUR TASK:
Create a "Criteria Response Matrix" in **Markdown format** that maps each RFP requirement to its response:
1. List each requirement with its ID
2. Provide the corresponding answer/response
3. Include page references where detailed response can be found
4. Show clear compliance for each requirement

Use Markdown table format:
| Req ID | Requirement | Response | Status |
|--------|-------------|----------|--------|
| REQ-001 | ... | ... | MET |

Format as a structured Markdown table.
"""
