from typing import List, Dict, Optional
from app.services.connectors import greenhouse, linkedin
from app.db.session import SessionLocal
from app.db.models.hr import Job, Application, SearchLog, HREmail
from datetime import datetime
import logging
import re
import json

logger = logging.getLogger(__name__)

def get_all_jobs(limit: int = 50, query: Optional[str] = None) -> List[Dict]:
    """Fetch all active jobs from the database, optionally filtered by query."""
    db = SessionLocal()
    try:
        query_obj = db.query(Job).filter(Job.is_active == True)
        
        if query:
            search = f"%{query}%"
            query_obj = query_obj.filter(
                (Job.title.ilike(search)) | 
                (Job.description.ilike(search)) |
                (Job.department.ilike(search))
            )
            
        jobs = query_obj.order_by(Job.posted_at.desc()).limit(limit).all()
        return [{
            "id": j.id,
            "title": j.title,
            "department": j.department,
            "location": j.location,
            "type": j.type,
            "description": j.description,
            "requirements": j.requirements,
            "salary_range": j.salary_range,
            "posted_at": j.posted_at.isoformat(),
            "applicant_count": len(j.applications)
        } for j in jobs]
    finally:
        db.close()

def apply_for_job(job_id: int, candidate_name: str, candidate_email: str, resume_text: str = "") -> Dict:
    """Submit an application for a job with AI match scoring."""
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            return {"success": False, "error": "Job not found"}

        # Calculate match score from requirement keyword overlap (honest, deterministic).
        # When no resume is provided we leave the score at 0 rather than fabricating one.
        match_score = 0
        if resume_text and job.requirements:
            match_count = sum(1 for req in job.requirements if req.lower() in resume_text.lower())
            total_reqs = len(job.requirements)
            if total_reqs > 0:
                match_score = int((match_count / total_reqs) * 100)

        application = Application(
            job_id=job_id,
            candidate_name=candidate_name,
            candidate_email=candidate_email,
            match_score=match_score,
            status="applied"
        )
        db.add(application)
        db.commit()
        db.refresh(application)
        
        return {
            "success": True, 
            "application_id": application.id, 
            "match_score": match_score,
            "message": "Application submitted successfully"
        }
    except Exception as e:
        logger.error(f"Error applying for job: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()

def log_search(query: str, user_identifier: str = "anonymous"):
    """Log a candidate's search query."""
    db = SessionLocal()
    try:
        log = SearchLog(query=query, user_identifier=user_identifier)
        db.add(log)
        db.commit()
    except Exception as e:
        logger.error(f"Error logging search: {e}")
    finally:
        db.close()

def get_live_searches(limit: int = 10) -> List[Dict]:
    """Get recent searches for the HR dashboard."""
    db = SessionLocal()
    try:
        searches = db.query(SearchLog).order_by(SearchLog.timestamp.desc()).limit(limit).all()
        return [{
            "id": s.id,
            "query": s.query,
            "user": s.user_identifier,
            "timestamp": s.timestamp.isoformat(),
            "time_ago": _time_ago(s.timestamp)
        } for s in searches]
    finally:
        db.close()

def _time_ago(dt):
    diff = datetime.utcnow() - dt
    minutes = int(diff.total_seconds() / 60)
    if minutes < 1: return "Just now"
    if minutes < 60: return f"{minutes}m ago"
    hours = int(minutes / 60)
    if hours < 24: return f"{hours}h ago"
    return f"{int(hours/24)}d ago"

def post_job(title: str, description: str, requirements: Optional[List[str]] = None) -> Dict:
    """
    Post a job to DB, Greenhouse and optionally to LinkedIn.
    """
    db = SessionLocal()
    try:
        # Save to DB
        job = Job(
            title=title,
            description=description,
            requirements=requirements or [],
            department="Engineering", # Default for now or parse
            location="Remote",
            type="Full-time",
            is_active=True
        )
        db.add(job)
        db.commit()
        db.refresh(job)
        
        # Post to Greenhouse (mock/connector)
        try:
            gh_job = greenhouse.post_job(title, description)
        except:
            gh_job = {}

        return {
            "success": True,
            "job": {
                "id": job.id,
                "title": job.title,
                "created_at": job.posted_at.isoformat()
            },
            "posted_to": ["internal_db", "greenhouse"]
        }
    except Exception as e:
        logger.error(f"Error posting job: {e}", exc_info=True)
        return {
            "success": False,
            "error": str(e)
        }
    finally:
        db.close()

def shortlist_candidates(
    skills: List[str],
    job_title: Optional[str] = None,
    experience_years: Optional[int] = None,
    limit: int = 5
) -> List[Dict]:
    """
    Shortlist real applicants from the database, ranked by match score.
    Optionally scoped to a job title; returns [] when there are no applicants.
    """
    db = SessionLocal()
    try:
        q = db.query(Application).join(Job, Application.job_id == Job.id)
        if job_title:
            q = q.filter(Job.title.ilike(f"%{job_title}%"))

        applicants = (
            q.order_by(Application.match_score.desc())
            .limit(limit)
            .all()
        )

        results = []
        for a in applicants:
            job = a.job if hasattr(a, "job") else db.query(Job).filter(Job.id == a.job_id).first()
            results.append({
                "id": a.id,
                "name": a.candidate_name,
                "email": a.candidate_email,
                "title": job.title if job else None,
                "match_score": a.match_score,
                "status": a.status,
            })
        return results
    except Exception as e:
        logger.error(f"Error shortlisting candidates: {e}", exc_info=True)
        return []
    finally:
        db.close()

def notify_manager(candidates: List[Dict], job_title: str, manager_email: Optional[str] = None) -> Dict:
    """Email the hiring manager a shortlist summary. Honest about delivery."""
    if not manager_email:
        return {
            "success": False,
            "message": "No manager email provided; shortlist not delivered.",
        }
    lines = [f"Shortlist for {job_title}:", ""]
    for c in candidates:
        lines.append(
            f"- {c.get('name', 'Unknown')} ({c.get('email', 'n/a')}) — "
            f"match {c.get('match_score', 'n/a')}"
        )
    body = "\n".join(lines)

    import asyncio
    from app.services.email_service import send_email
    try:
        sent = asyncio.run(send_email(manager_email, f"Candidate shortlist: {job_title}", body))
    except RuntimeError:
        # Already inside an event loop (called from async context)
        loop = asyncio.new_event_loop()
        try:
            sent = loop.run_until_complete(send_email(manager_email, f"Candidate shortlist: {job_title}", body))
        finally:
            loop.close()
    return {
        "success": bool(sent),
        "message": (
            f"Notified manager about {len(candidates)} candidates for {job_title}"
            if sent else "Failed to email manager"
        ),
    }

def handle_hr_request(message: str) -> Dict:
    """
    Main entry point for HR service requests via Chat.
    """
    return {"message": "HR Service processed request: " + message}

def get_emails() -> List[Dict]:
    """Fetch all HR emails/announcements."""
    db = SessionLocal()
    try:
        emails = db.query(HREmail).order_by(HREmail.created_at.desc()).all()
        return [{
            "id": e.id,
            "title": e.title,
            "email_address": e.email_address,
            "content": e.content,
            "type": e.type,
            "created_at": e.created_at.isoformat()
        } for e in emails]
    finally:
        db.close()

def post_email(title: str, content: str, email_address: Optional[str] = None, type: str = "activity") -> Dict:
    """Post a new HR email/announcement."""
    db = SessionLocal()
    try:
        email = HREmail(
            title=title,
            content=content,
            email_address=email_address,
            type=type
        )
        db.add(email)
        db.commit()
        db.refresh(email)
        return {"success": True, "id": email.id}
    except Exception as e:
        logger.error(f"Error posting email: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()
