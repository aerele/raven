import frappe
from frappe.utils.caching import redis_cache
from raven.api.raven_users import get_users

def set_user_active():
	# Set the user's session ID in the cache
	frappe.cache().set_value(
		f"raven_user_session_{frappe.session.user}", frappe.session.user, expires_in_sec=900
	)


def set_user_inactive():
	# Remove the user's session ID from the cache
	frappe.cache().delete_key(f"raven_user_session_{frappe.session.user}")
	# Persist the last-seen timestamp so other users can see when they were active
	frappe.db.set_value("Raven User", {"user": frappe.session.user}, "last_seen", frappe.utils.now(), update_modified=False)
	# Clear the cached user list so the new last_seen value is returned by get_users
	get_users.clear_cache()


@frappe.whitelist()
def get_active_users():
	# Get all the cache keys that match the pattern 'raven_user_session_*'
	user_session_keys = frappe.cache().get_keys("raven_user_session_*")
	# Decode the keys and split them to get the key name
	decoded_keys = [key.decode("utf-8").split("|")[1] for key in user_session_keys]
	# Get the user IDs from the cache
	user_ids = [frappe.cache().get_value(key) for key in decoded_keys]

	return user_ids


@frappe.whitelist()
def refresh_user_active_state(deactivate: str | bool = False) -> str:
	if isinstance(deactivate, str):
		deactivate = True if deactivate.lower() == "true" else False
	if deactivate:
		set_user_inactive()
		# Also update last_seen when heartbeat detects inactivity
		frappe.db.set_value("Raven User", {"user": frappe.session.user}, "last_seen", frappe.utils.now(), update_modified=False)
	else:
		set_user_active()

	# // nosemgrep This has to be published to all the users
	frappe.publish_realtime(
		"raven:user_active_state_updated",
		{"user": frappe.session.user, "active": not deactivate},
	)  # nosemgrep

	return "ok"
