# This is the path of this file https://github.com/mohammadfaizan47/RecruitAI/blob/main/backend/test_notifications.py
from app.services.s3_service import (
    create_notification,
    list_notifications,
    mark_notification_as_read,
    mark_all_notifications_as_read,
)

print("\n1. Creating test notification...")

created = create_notification(
    event_type="candidate_uploaded",
    title="New candidate uploaded",
    message="Test Candidate has been added to RecruitAI.",
    link="/candidates",
)

print("Created:", created)

print("\n2. Fetching notifications...")

result = list_notifications(limit=50)
print("Total:", result["total"])
print("Unread:", result["unread_count"])

for notification in result["notifications"]:
    print(notification)

print("\n3. Marking test notification as read...")

notification_id = created["notification_id"]
updated = mark_notification_as_read(notification_id)

print("Updated:", updated)

print("\n4. Checking final notification state...")

final_result = list_notifications(limit=50)
print("Unread:", final_result["unread_count"])

print("\nNotification backend test completed.")
