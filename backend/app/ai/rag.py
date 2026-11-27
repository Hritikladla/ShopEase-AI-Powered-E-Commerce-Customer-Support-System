"""Simple keyword-based RAG over the return policy document."""
import os
import re
from typing import List

POLICY_PATH = os.environ.get("POLICY_PATH", "/data/return_policy.txt")
_POLICY_SECTIONS: List[dict] = []


def _load_policy():
    global _POLICY_SECTIONS
    if _POLICY_SECTIONS:
        return
    try:
        with open(POLICY_PATH, "r") as f:
            text = f.read()
    except FileNotFoundError:
        # Try local path for dev
        local = os.path.join(os.path.dirname(__file__), "../../../data/return_policy.txt")
        with open(local, "r") as f:
            text = f.read()

    # Split by section headers (all-caps lines or lines ending with newline after ===)
    sections = re.split(r"\n(?=[A-Z][A-Z\s&]+\n[-=])", text)
    for section in sections:
        lines = section.strip().split("\n")
        title = lines[0].strip()
        body = "\n".join(lines[1:]).strip()
        _POLICY_SECTIONS.append({"title": title, "body": body})


def search_return_policy(category: str = "", query: str = "") -> str:
    """Return relevant policy sections for a category or free-text query."""
    _load_policy()
    keywords = set((category + " " + query).lower().split())

    # Score each section by keyword overlap
    scored = []
    for section in _POLICY_SECTIONS:
        text = (section["title"] + " " + section["body"]).lower()
        score = sum(1 for kw in keywords if kw in text and len(kw) > 2)
        if score > 0:
            scored.append((score, section))

    scored.sort(key=lambda x: -x[0])
    if not scored:
        return "No specific policy found. General return window is 30 days from delivery for most items."

    top = scored[:2]
    result = []
    for _, section in top:
        result.append(f"**{section['title']}**\n{section['body']}")

    return "\n\n".join(result)
