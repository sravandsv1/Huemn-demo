import os
import uuid
from typing import Optional, List, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.db.models.gov import GovCase, GovDocument, GovAuditLog, SchoolAttendance, SchoolExam, SchoolExamSubmission
from app.api.auth import get_current_user
from app.db.models.subscription import UserAccount

router = APIRouter()

GOV_UPLOAD_DIR = os.path.join("uploads", "gov")
os.makedirs(GOV_UPLOAD_DIR, exist_ok=True)

VALID_VERTICALS = {"ca", "lawyer", "police", "school"}


def _audit(
    db: Session,
    vertical: str,
    action: str,
    user_id: Optional[int],
    case_id: Optional[int] = None,
    details: Optional[dict] = None,
    ip: Optional[str] = None,
):
    db.add(
        GovAuditLog(
            vertical=vertical,
            case_id=case_id,
            user_id=user_id,
            action=action,
            details=details or {},
            ip_address=ip,
        )
    )


class GovCaseCreate(BaseModel):
    vertical: str
    title: str
    agent_id: Optional[int] = None
    case_data: Optional[dict] = None
    priority: Optional[str] = "normal"


class GovCaseUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None
    case_data: Optional[dict] = None
    assigned_to: Optional[int] = None
    priority: Optional[str] = None


class AttendanceCreate(BaseModel):
    student_id: str
    student_name: str
    class_name: Optional[str] = None
    date: str
    status: str = "present"


class ExamCreate(BaseModel):
    title: str
    subject: Optional[str] = None
    class_name: Optional[str] = None
    questions: Optional[list] = None
    duration_minutes: int = 60


class ExamSubmit(BaseModel):
    exam_id: int
    student_id: str
    student_name: str
    answers: dict


@router.get("/verticals")
async def list_verticals():
    return [
        {"id": "ca", "label": "CA & Tax", "icon": "📊"},
        {"id": "lawyer", "label": "Legal Services", "icon": "⚖️"},
        {"id": "police", "label": "Police Lookup", "icon": "🚔"},
        {"id": "school", "label": "School Portal", "icon": "🎓"},
    ]


@router.get("/cases")
async def list_cases(
    vertical: Optional[str] = None,
    status: Optional[str] = None,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(GovCase)
    if vertical:
        if vertical not in VALID_VERTICALS:
            raise HTTPException(status_code=400, detail="Invalid vertical")
        q = q.filter(GovCase.vertical == vertical)
    if status:
        q = q.filter(GovCase.status == status)
    q = q.order_by(GovCase.created_at.desc())
    cases = q.limit(100).all()
    return [
        {
            "id": c.id,
            "vertical": c.vertical,
            "title": c.title,
            "status": c.status,
            "priority": c.priority,
            "case_data": c.case_data,
            "agent_id": c.agent_id,
            "assigned_to": c.assigned_to,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
        }
        for c in cases
    ]


@router.post("/cases")
async def create_case(
    body: GovCaseCreate,
    request: Request,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.vertical not in VALID_VERTICALS:
        raise HTTPException(status_code=400, detail="Invalid vertical")
    case = GovCase(
        vertical=body.vertical,
        title=body.title,
        agent_id=body.agent_id,
        user_id=user.id,
        case_data=body.case_data or {},
        priority=body.priority or "normal",
        status="intake",
    )
    db.add(case)
    db.commit()
    db.refresh(case)
    _audit(db, body.vertical, "case_created", user.id, case.id, {"title": body.title}, request.client.host if request.client else None)
    db.commit()
    return {"id": case.id, "status": case.status, "vertical": case.vertical, "title": case.title}


@router.patch("/cases/{case_id}")
async def update_case(
    case_id: int,
    body: GovCaseUpdate,
    request: Request,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = db.query(GovCase).filter(GovCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if body.status is not None:
        case.status = body.status
    if body.title is not None:
        case.title = body.title
    if body.case_data is not None:
        case.case_data = body.case_data
    if body.assigned_to is not None:
        case.assigned_to = body.assigned_to
    if body.priority is not None:
        case.priority = body.priority
    db.commit()
    _audit(db, case.vertical, "case_updated", user.id, case.id, body.model_dump(exclude_none=True), request.client.host if request.client else None)
    db.commit()
    return {"id": case.id, "status": case.status}


@router.post("/cases/{case_id}/documents")
async def upload_case_document(
    case_id: int,
    request: Request,
    file: UploadFile = File(...),
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = db.query(GovCase).filter(GovCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    ext = os.path.splitext(file.filename or "file")[1].lower()
    allowed_exts = {".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".txt",
                    ".md", ".csv", ".json", ".doc", ".docx", ".xls", ".xlsx"}
    if ext not in allowed_exts:
        raise HTTPException(status_code=400, detail=f"File type '{ext or 'unknown'}' is not allowed")
    safe_name = f"{uuid.uuid4().hex}{ext}"
    vertical_dir = os.path.join(GOV_UPLOAD_DIR, case.vertical, str(case_id))
    os.makedirs(vertical_dir, exist_ok=True)
    path = os.path.join(vertical_dir, safe_name)
    content = await file.read()
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 25 MB limit")
    with open(path, "wb") as f:
        f.write(content)
    doc = GovDocument(
        case_id=case_id,
        file_name=file.filename or safe_name,
        file_path=path,
        file_type=file.content_type,
        uploaded_by=user.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    _audit(db, case.vertical, "document_uploaded", user.id, case_id, {"file": doc.file_name}, request.client.host if request.client else None)
    db.commit()
    return {"id": doc.id, "file_name": doc.file_name, "case_id": case_id}


@router.get("/cases/{case_id}/documents")
async def list_case_documents(
    case_id: int,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    docs = db.query(GovDocument).filter(GovDocument.case_id == case_id).all()
    return [{"id": d.id, "file_name": d.file_name, "file_type": d.file_type, "created_at": d.created_at.isoformat() if d.created_at else None} for d in docs]


@router.get("/audit")
async def list_audit_logs(
    vertical: Optional[str] = None,
    case_id: Optional[int] = None,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(GovAuditLog)
    if vertical:
        q = q.filter(GovAuditLog.vertical == vertical)
    if case_id:
        q = q.filter(GovAuditLog.case_id == case_id)
    logs = q.order_by(GovAuditLog.created_at.desc()).limit(200).all()
    return [
        {
            "id": l.id,
            "vertical": l.vertical,
            "case_id": l.case_id,
            "action": l.action,
            "details": l.details,
            "created_at": l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
    ]


# --- School-specific ---

@router.post("/school/attendance")
async def mark_attendance(
    body: AttendanceCreate,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = SchoolAttendance(
        student_id=body.student_id,
        student_name=body.student_name,
        class_name=body.class_name,
        date=body.date,
        status=body.status,
        recorded_by=user.id,
    )
    db.add(row)
    db.commit()
    _audit(db, "school", "attendance_marked", user.id, None, body.model_dump())
    db.commit()
    return {"ok": True}


@router.get("/school/attendance")
async def get_attendance(
    date: Optional[str] = None,
    class_name: Optional[str] = None,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(SchoolAttendance)
    if date:
        q = q.filter(SchoolAttendance.date == date)
    if class_name:
        q = q.filter(SchoolAttendance.class_name == class_name)
    rows = q.order_by(SchoolAttendance.created_at.desc()).limit(500).all()
    return [
        {
            "id": r.id,
            "student_id": r.student_id,
            "student_name": r.student_name,
            "class_name": r.class_name,
            "date": r.date,
            "status": r.status,
        }
        for r in rows
    ]


@router.post("/school/exams")
async def create_exam(
    body: ExamCreate,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = SchoolExam(
        title=body.title,
        subject=body.subject,
        class_name=body.class_name,
        questions=body.questions or [],
        duration_minutes=body.duration_minutes,
        created_by=user.id,
    )
    db.add(exam)
    db.commit()
    db.refresh(exam)
    _audit(db, "school", "exam_created", user.id, None, {"exam_id": exam.id, "title": exam.title})
    db.commit()
    return {"id": exam.id, "title": exam.title}


@router.get("/school/exams")
async def list_exams(
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exams = db.query(SchoolExam).filter(SchoolExam.is_active == True).order_by(SchoolExam.created_at.desc()).all()
    return [
        {
            "id": e.id,
            "title": e.title,
            "subject": e.subject,
            "class_name": e.class_name,
            "duration_minutes": e.duration_minutes,
            "question_count": len(e.questions or []),
        }
        for e in exams
    ]


@router.get("/school/exams/{exam_id}")
async def get_exam(
    exam_id: int,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = db.query(SchoolExam).filter(SchoolExam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return {
        "id": exam.id,
        "title": exam.title,
        "subject": exam.subject,
        "class_name": exam.class_name,
        "questions": exam.questions,
        "duration_minutes": exam.duration_minutes,
    }


@router.post("/school/exams/submit")
async def submit_exam(
    body: ExamSubmit,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = db.query(SchoolExam).filter(SchoolExam.id == body.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    score = 0
    questions = exam.questions or []
    for i, q in enumerate(questions):
        if not isinstance(q, dict):
            continue
        correct = q.get("answer")
        key = str(i)
        given = body.answers.get(key) or body.answers.get(q.get("id", key))
        if correct is not None and str(given).strip().lower() == str(correct).strip().lower():
            score += 1
    sub = SchoolExamSubmission(
        exam_id=body.exam_id,
        student_id=body.student_id,
        student_name=body.student_name,
        answers=body.answers,
        score=score,
        status="graded",
    )
    db.add(sub)
    db.commit()
    _audit(db, "school", "exam_submitted", user.id, None, {"exam_id": body.exam_id, "score": score})
    db.commit()
    return {"ok": True, "score": score, "total": len(questions)}
