
import sys
from sqlalchemy.orm import Session
from app.db.session import SessionLocal
from app.db.models.subscription import UserAccount

def set_user_as_admin(email: str):
    db = SessionLocal()
    try:
        user = db.query(UserAccount).filter(UserAccount.email == email).first()
        if not user:
            print(f"User with email {email} not found!")
            return
        user.role = "admin"
        db.commit()
        print(f"Successfully set {email}'s role to admin!")
    finally:
        db.close()

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python set_user_admin.py <user_email>")
        sys.exit(1)
    email = sys.argv[1]
    set_user_as_admin(email)

