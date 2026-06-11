from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Boolean
from sqlalchemy.sql import func
from app.db.base import Base


class GovCase(Base):
    """Shared case/matter/record for regulated verticals."""
    __tablename__ = "gov_cases"

    id = Column(Integer, primary_key=True, index=True)
    vertical = Column(String(32), nullable=False, index=True)  # ca, lawyer, police, school
    agent_id = Column(Integer, ForeignKey("agents.id"), nullable=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    title = Column(String(500), nullable=False)
    status = Column(String(64), default="intake", index=True)  # intake, review, approved, rejected, closed
    priority = Column(String(32), default="normal")
    case_data = Column(JSON, nullable=True)
    assigned_to = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class GovDocument(Base):
    __tablename__ = "gov_documents"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("gov_cases.id"), nullable=False, index=True)
    file_name = Column(String(512), nullable=False)
    file_path = Column(String(1024), nullable=False)
    file_type = Column(String(128), nullable=True)
    uploaded_by = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class GovAuditLog(Base):
    __tablename__ = "gov_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    vertical = Column(String(32), nullable=False, index=True)
    case_id = Column(Integer, ForeignKey("gov_cases.id"), nullable=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    action = Column(String(128), nullable=False)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class SchoolAttendance(Base):
    __tablename__ = "school_attendance"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(128), nullable=False, index=True)
    student_name = Column(String(255), nullable=False)
    class_name = Column(String(128), nullable=True)
    date = Column(String(32), nullable=False, index=True)
    status = Column(String(32), default="present")  # present, absent, late
    recorded_by = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class SchoolExam(Base):
    __tablename__ = "school_exams"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(128), nullable=True)
    class_name = Column(String(128), nullable=True)
    questions = Column(JSON, nullable=True)
    duration_minutes = Column(Integer, default=60)
    is_active = Column(Boolean, default=True)
    created_by = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class SchoolExamSubmission(Base):
    __tablename__ = "school_exam_submissions"

    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("school_exams.id"), nullable=False, index=True)
    student_id = Column(String(128), nullable=False, index=True)
    student_name = Column(String(255), nullable=False)
    answers = Column(JSON, nullable=True)
    score = Column(Integer, nullable=True)
    status = Column(String(32), default="submitted")
    submitted_at = Column(DateTime(timezone=True), server_default=func.now())
