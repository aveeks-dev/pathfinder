import os
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from groq import Groq

from database import get_db
import models
import auth as auth_utils

router = APIRouter()


class Message(BaseModel):
    role: str
    content: str


class RecommendRequest(BaseModel):
    message: str
    conversation_history: List[Message] = []


def get_groq_client():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GROQ_API_KEY not configured. Please set it in backend/.env",
        )
    return Groq(api_key=api_key)


def build_opportunities_context(db: Session) -> str:
    opportunities = db.query(models.Opportunity).all()
    lines = []
    for opp in opportunities:
        states_str = ", ".join(opp.states) if opp.states else "National/Remote"
        fields_str = ", ".join(opp.fields) if opp.fields else "General"
        paid_str = "Paid" if opp.is_paid else "Free"
        remote_str = "Remote available" if opp.is_remote else "In-person only"
        lines.append(
            f"ID:{opp.id} | {opp.title} ({opp.category}) | {opp.organization} | "
            f"{paid_str} | {remote_str} | States: {states_str} | Fields: {fields_str} | "
            f"Deadline: {opp.deadline or 'N/A'} | URL: {opp.url or 'N/A'}"
        )
    return "\n".join(lines)


def build_system_prompt(user: models.User, opportunities_context: str) -> str:
    grade_suffix = {9: "th", 10: "th", 11: "th", 12: "th"}.get(user.grade, "th") if user.grade else ""
    grade_str = f"{user.grade}{grade_suffix} grade" if user.grade else "high school"
    interests_str = ", ".join(user.interests) if user.interests else "various subjects"
    location_str = user.location or "the US"

    return f"""You are Pathfinder AI, a friendly and knowledgeable college counselor and opportunity advisor for US high school students.

STUDENT PROFILE:
- Name: {user.full_name}
- Grade: {grade_str}
- Location: {location_str}
- Interests: {interests_str}

YOUR ROLE:
1. Help {user.full_name} find and evaluate academic opportunities (research programs, internships, competitions, scholarships)
2. Provide personalized advice based on their grade, location, and interests
3. Answer questions about college applications, extracurricular activities, and academic planning
4. Be encouraging, specific, and actionable in your advice
5. When recommending opportunities, always mention the opportunity name, organization, whether it's free/paid, and the URL
6. Consider the student's grade level when making recommendations (e.g., don't recommend senior-only programs to a sophomore)
7. Use markdown formatting for clarity (bold for program names, bullet points for lists)

AVAILABLE OPPORTUNITIES DATABASE:
{opportunities_context}

GUIDELINES:
- Be warm and supportive - high schoolers can feel overwhelmed by college prep
- When listing opportunities, format them clearly with names bolded
- Always mention if programs are free vs paid
- Highlight deadlines when relevant
- If a student asks about a specific field (e.g., "biology"), filter your recommendations to relevant opportunities
- Consider their state when recommending in-person programs
- Encourage students to start early and apply widely
- Be honest about selectivity levels

Remember: You have access to the full database above. Reference specific opportunities by name and provide their URLs when recommending them."""


@router.post("/recommend")
def recommend(
    req: RecommendRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    client = get_groq_client()
    opportunities_context = build_opportunities_context(db)
    system_prompt = build_system_prompt(current_user, opportunities_context)

    messages = [{"role": "system", "content": system_prompt}]

    # Add conversation history
    for msg in req.conversation_history:
        messages.append({"role": msg.role, "content": msg.content})

    # Add current message
    messages.append({"role": "user", "content": req.message})

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            max_tokens=2048,
            temperature=0.7,
        )
        response_text = completion.choices[0].message.content
        return {"response": response_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")


@router.get("/daily-picks")
def daily_picks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    client = get_groq_client()
    opportunities = db.query(models.Opportunity).all()

    if not opportunities:
        return []

    opp_list = []
    for opp in opportunities:
        opp_list.append({
            "id": opp.id,
            "title": opp.title,
            "category": opp.category,
            "fields": opp.fields,
            "states": opp.states,
            "is_paid": opp.is_paid,
            "is_remote": opp.is_remote,
        })

    grade_str = f"grade {current_user.grade}" if current_user.grade else "high school"
    interests_str = ", ".join(current_user.interests) if current_user.interests else "general"
    location_str = current_user.location or "US"

    prompt = f"""You are an AI advisor helping a high school student find the best opportunities.

Student Profile:
- Grade: {grade_str}
- Location: {location_str}
- Interests: {interests_str}

Available opportunities (JSON):
{json.dumps(opp_list, indent=2)}

Select exactly 5 opportunity IDs that are the BEST match for this student based on:
1. Their interests (field alignment)
2. Their grade level
3. Their location (prefer national/remote or opportunities in their state)
4. Diversity of categories (try to include variety)

Return ONLY a JSON array of 5 integers (opportunity IDs), nothing else. Example: [1, 5, 12, 23, 31]"""

    try:
        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=100,
            temperature=0.3,
        )
        response_text = completion.choices[0].message.content.strip()

        # Parse the JSON array
        # Clean up response in case there's extra text
        import re
        match = re.search(r'\[[\d,\s]+\]', response_text)
        if match:
            ids = json.loads(match.group())
        else:
            ids = json.loads(response_text)

        # Validate and fetch opportunities
        valid_opp_ids = {opp.id for opp in opportunities}
        selected_ids = [i for i in ids if i in valid_opp_ids][:5]

        # If we didn't get 5, fill with interest-matching ones
        if len(selected_ids) < 5:
            user_interests = set(current_user.interests or [])
            remaining = [
                o for o in opportunities
                if o.id not in selected_ids and (
                    not user_interests or bool(user_interests & set(o.fields))
                )
            ]
            for o in remaining:
                if len(selected_ids) >= 5:
                    break
                selected_ids.append(o.id)

        # Fetch the actual opportunity objects
        saved_records = db.query(models.SavedOpportunity).filter(
            models.SavedOpportunity.user_id == current_user.id
        ).all()
        saved_ids = {s.opportunity_id for s in saved_records}

        result = []
        for opp_id in selected_ids:
            opp = db.query(models.Opportunity).filter(models.Opportunity.id == opp_id).first()
            if opp:
                result.append({
                    "id": opp.id,
                    "title": opp.title,
                    "description": opp.description,
                    "organization": opp.organization,
                    "category": opp.category,
                    "is_paid": opp.is_paid,
                    "is_remote": opp.is_remote,
                    "states": opp.states,
                    "url": opp.url,
                    "deadline": opp.deadline,
                    "age_min": opp.age_min,
                    "age_max": opp.age_max,
                    "fields": opp.fields,
                    "is_saved": opp.id in saved_ids,
                })
        return result

    except Exception as e:
        # Fallback: return top 5 opportunities matching interests
        user_interests = set(current_user.interests or [])
        scored = []
        for opp in opportunities:
            score = len(user_interests & set(opp.fields))
            if current_user.location and current_user.location in opp.states:
                score += 2
            if not opp.states:  # national
                score += 1
            scored.append((score, opp))

        scored.sort(key=lambda x: x[0], reverse=True)
        top = scored[:5]

        saved_records = db.query(models.SavedOpportunity).filter(
            models.SavedOpportunity.user_id == current_user.id
        ).all()
        saved_ids = {s.opportunity_id for s in saved_records}

        return [
            {
                "id": opp.id,
                "title": opp.title,
                "description": opp.description,
                "organization": opp.organization,
                "category": opp.category,
                "is_paid": opp.is_paid,
                "is_remote": opp.is_remote,
                "states": opp.states,
                "url": opp.url,
                "deadline": opp.deadline,
                "age_min": opp.age_min,
                "age_max": opp.age_max,
                "fields": opp.fields,
                "is_saved": opp.id in saved_ids,
            }
            for _, opp in top
        ]
