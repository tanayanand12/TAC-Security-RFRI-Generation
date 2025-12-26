"""
proposal_rag_module.py
---------------------------------
RAG module for generating proposal / RFI answers
using retrieved context chunks from past documents.
"""

import os
import logging
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv
import openai
from langchain_core.documents import Document
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

class ProposalRAG:
    """RAG system for proposal / RFI response drafting."""

    def __init__(
        self,
        api_key: str = OPENAI_API_KEY,
        model: str = "gpt-4-turbo",
        temperature: float = 0.2,
        max_tokens: int = 1000,
    ):
        load_dotenv()
        self.model = model
        self.temperature = temperature
        self.max_tokens = max_tokens

        # API key setup
        self.api_key = api_key or OPENAI_API_KEY
        if not self.api_key:
            raise ValueError("Missing OPENAI_API_KEY")
        self.client = openai.OpenAI(api_key=self.api_key)
        self.async_client = openai.AsyncOpenAI(api_key=self.api_key)

    # ------------------------------------------------------------------ #
    def generate_answer(self, question: str, contexts: List[Document]) -> Dict[str, Any]:
        """Generate a proposal-style answer from retrieved contexts."""
        try:
            # print(f"\n\n\n works till here 1\n\n\n")
            prompt = self._prepare_prompt(question, contexts)
            # print(f"\n\n\n works till here 2\n\n\n")
            response = self.client.responses.create(
                model=self.model,
                input=prompt,
                max_output_tokens=self.max_tokens,
                # reasoning={"effort": "medium"},
            )
            # print(f"\n\n\n works till here 3\n\n\n")

            answer = response.output_text.strip()
            # print(f"\n\n\n answer: {answer}\n\n\n")
            # print(f"\n\n\n contexts: {contexts}\n\n\n")

            citations = []
            for i, doc in enumerate(contexts):
                citations.append({
                    "id": f"[{i+1}]",
                    "source": doc.metadata.get("source", "unknown"),
                    "page": doc.metadata.get("page_number"),
                })

            return {
                "question": question,
                "answer": answer,
                "citations": citations,
            }

        except Exception as e:
            logger.error(f"ProposalRAG error: {e}")
            return {"question": question, "answer": "", "citations": []}
    async def async_generate_answer(self, question: str, contexts: List[Document]) -> str:
        """Async version of generate_answer for concurrent execution."""
        prompt = self._prepare_prompt(question, contexts)
        resp = await self.async_client.responses.create(
            model=self.model,
            input=prompt,
            max_output_tokens=self.max_tokens,
            # reasoning={"effort": "medium"},
        )
        return resp.output_text.strip()
    # ------------------------------------------------------------------ #
    def _prepare_prompt(self, question: str, contexts: List[Document]) -> str:
        """Compose an instruction + context block for the LLM."""
        context_texts = []
        for i, doc in enumerate(contexts):
            src = doc.metadata.get("source", "unknown")
            pg = doc.metadata.get("page_number")
            header = f"[{i+1}] ({src}{f', page {pg}' if pg else ''})"
            context_texts.append(f"{header}\n{doc.page_content.strip()}\n")

        joined_context = "\n\n".join(context_texts)

        prompt = f"""
System: You are a senior proposal and RFI response writer.
You prepare well-structured, factual answers for government solicitations
based strictly on the provided source material.

User:
Write a clear and professional response to the following RFI question.

Question:
{question}

Context (from past proposals and RFIs):
{joined_context}

Guidelines:
- Use the context only; do NOT invent data.
- Write in formal third-person proposal tone.
- Summarize or rephrase as needed; keep facts accurate.
- Combine insights across multiple sources logically.
- Include citations like [1], [2] at appropriate points.
- Organize with short paragraphs or bullets if natural.

Output format:
Answer text suitable for inclusion in a proposal section,
followed by citation markers [1], [2] where relevant.
"""
        return prompt.strip()
