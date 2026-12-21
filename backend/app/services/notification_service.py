from datetime import date, datetime
from typing import Optional, Tuple
from sqlalchemy.orm import Session

from app.models import Appointment, AppointmentStatus, Notification


def _slot_sort_key(slot: str) -> Tuple[int, str]:
    try:
        dt = datetime.strptime(slot.strip().upper(), "%I:%M %p")
        return (dt.hour * 60 + dt.minute, slot)
    except ValueError:
        return (9999, slot)


def get_queue_info(db: Session, appointment: Appointment) -> Tuple[Optional[int], Optional[int]]:
    """Return (1-based queue_position, patients_ahead) for an active appointment."""
    if appointment.status not in (
        AppointmentStatus.PENDING.value,
        AppointmentStatus.CONFIRMED.value,
    ):
        return (None, None)

    active = (
        db.query(Appointment)
        .filter(
            Appointment.doctor_id == appointment.doctor_id,
            Appointment.appointment_date == appointment.appointment_date,
            Appointment.status.in_(
                [AppointmentStatus.PENDING.value, AppointmentStatus.CONFIRMED.value]
            ),
        )
        .all()
    )
    active.sort(key=lambda a: (_slot_sort_key(a.time_slot), a.id))
    for idx, appt in enumerate(active):
        if appt.id == appointment.id:
            return (idx + 1, idx)
    return (None, None)


def _create_unique_notification(
    db: Session,
    user_id: int,
    appointment_id: int,
    notification_type: str,
    title: str,
    message: str,
) -> Notification:
    existing = (
        db.query(Notification)
        .filter(
            Notification.user_id == user_id,
            Notification.appointment_id == appointment_id,
            Notification.notification_type == notification_type,
        )
        .first()
    )
    if existing:
        existing.title = title
        existing.message = message
        existing.is_read = False
        return existing

    notif = Notification(
        user_id=user_id,
        appointment_id=appointment_id,
        notification_type=notification_type,
        title=title,
        message=message,
        channel="In-App & Demo SMS",
        is_read=False,
    )
    db.add(notif)
    return notif


def notify_on_booking(db: Session, appointment: Appointment, rescheduled: bool = False) -> None:
    """Create initial queue notification when an appointment is booked or rescheduled."""
    queue_pos, ahead = get_queue_info(db, appointment)
    if queue_pos is None or ahead is None:
        return

    doc_name = appointment.doctor.user.name if appointment.doctor and appointment.doctor.user else "your doctor"
    verb = "rescheduled" if rescheduled else "booked"

    if ahead == 1:
        _create_unique_notification(
            db,
            user_id=appointment.patient_id,
            appointment_id=appointment.id,
            notification_type="one_person_before",
            title="Queue Alert: 1 Person Ahead of You",
            message=(
                f"Appointment #{appointment.id} {verb} with {doc_name} (Bapuji Hospital, Davangere) "
                f"on {appointment.appointment_date} at {appointment.time_slot}. "
                "There is only 1 patient before you — please arrive 10–15 minutes early."
            ),
        )
    elif ahead == 0:
        _create_unique_notification(
            db,
            user_id=appointment.patient_id,
            appointment_id=appointment.id,
            notification_type="turn_next",
            title="Queue #1: You Are First in Line",
            message=(
                f"Appointment #{appointment.id} {verb} with {doc_name} on {appointment.appointment_date} "
                f"at {appointment.time_slot}. No patients are ahead of you right now."
            ),
        )
    else:
        _create_unique_notification(
            db,
            user_id=appointment.patient_id,
            appointment_id=appointment.id,
            notification_type="booking_confirmed",
            title=f"Appointment {verb.title()} (Queue #{queue_pos})",
            message=(
                f"Appointment #{appointment.id} {verb} with {doc_name} on {appointment.appointment_date} "
                f"at {appointment.time_slot}. Currently {ahead} patients are ahead of you; "
                "we will notify you automatically when 1 person remains before your turn."
            ),
        )
    db.commit()


def notify_queue_progression(
    db: Session,
    doctor_id: int,
    appointment_date: date,
    changed_appointment: Appointment,
) -> None:
    """
    When a patient's appointment is Completed, Cancelled, or Confirmed, update & notify
    upcoming active patients in the same doctor/date queue (specifically alerting when
    1 person remains before their turn or when the 1 person before them finishes).
    """
    doc_name = (
        changed_appointment.doctor.user.name
        if changed_appointment.doctor and changed_appointment.doctor.user
        else "your doctor"
    )
    room = (
        (changed_appointment.doctor.availability or {}).get("room_number")
        if changed_appointment.doctor
        else None
    )
    room_text = f" ({room})" if room else ""

    if changed_appointment.status == AppointmentStatus.CONFIRMED.value:
        _create_unique_notification(
            db,
            user_id=changed_appointment.patient_id,
            appointment_id=changed_appointment.id,
            notification_type="appointment_confirmed",
            title="Appointment Confirmed by Doctor",
            message=(
                f"Your appointment #{changed_appointment.id} with {doc_name} on "
                f"{appointment_date} at {changed_appointment.time_slot} has been confirmed."
            ),
        )

    if changed_appointment.status in (
        AppointmentStatus.COMPLETED.value,
        AppointmentStatus.CANCELLED.value,
    ):
        active_queue = (
            db.query(Appointment)
            .filter(
                Appointment.doctor_id == doctor_id,
                Appointment.appointment_date == appointment_date,
                Appointment.status.in_(
                    [AppointmentStatus.PENDING.value, AppointmentStatus.CONFIRMED.value]
                ),
            )
            .all()
        )
        active_queue.sort(key=lambda a: (_slot_sort_key(a.time_slot), a.id))

        # Index 0: The patient right after the completed/cancelled visit -> Your Turn Next!
        if len(active_queue) >= 1:
            next_appt = active_queue[0]
            _create_unique_notification(
                db,
                user_id=next_appt.patient_id,
                appointment_id=next_appt.id,
                notification_type="turn_next",
                title="Your Turn Next! (Patient Before You Finished)",
                message=(
                    f"Queue Update: The patient before you with {doc_name} has completed/updated. "
                    f"Your appointment #{next_appt.id} ({next_appt.time_slot}) is now NEXT in line{room_text}."
                ),
            )

        # Index 1: Only 1 person remains ahead of this patient -> 1 Person Before You Alert!
        if len(active_queue) >= 2:
            second_appt = active_queue[1]
            _create_unique_notification(
                db,
                user_id=second_appt.patient_id,
                appointment_id=second_appt.id,
                notification_type="one_person_before",
                title="Queue Alert: 1 Person Before Your Turn",
                message=(
                    f"Get Ready: Only 1 patient remains ahead of you for {doc_name} on "
                    f"{appointment_date} (your slot: {second_appt.time_slot}){room_text}. "
                    "Please be ready near the OPD waiting area."
                ),
            )

    db.commit()
