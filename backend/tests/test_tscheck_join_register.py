"""Criterion: Become a Jester creates an account-bound member (+ /api/me recognition)."""

import os

from pymongo import MongoClient

from .conftest import JESTER_A_USER_ID, account_lock, fresh_token_for


def _delete_member(member_id: str) -> None:
    mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    mc[os.environ.get("DB_NAME", "app")]["members"].delete_one({"id": member_id})
    mc.close()


def test_register_creates_jester_and_me_recognizes(client, mongo_cleanup):
    with account_lock(JESTER_A_USER_ID):
        # Ensure a clean slate for this Clerk test account before asserting.
        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        me_before = client.get("/me", headers=headers)
        if me_before.status_code == 200 and me_before.json().get("member"):
            _delete_member(me_before.json()["member"]["id"])

        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}

        # Unauthenticated /me is rejected.
        r_unauth = client.get("/me")
        assert r_unauth.status_code == 401, r_unauth.text

        # Register (join) as a Jester.
        body = {"name": "tscheck-join-member", "pledge": "I pledge my loyalty to the tscheck suite."}
        r = client.post("/members/register", headers=headers, json=body)
        assert r.status_code == 200, r.text
        member = r.json()
        mongo_cleanup("members", member["id"])
        assert member["rank"] == "jester"
        assert member["loyalty_score"] == 50.0
        assert member["name"] == "tscheck-join-member"
        assert member["claimed"] is True

        # /me now recognizes the bound member.
        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        r_me = client.get("/me", headers=headers)
        assert r_me.status_code == 200, r_me.text
        assert r_me.json()["member"]["id"] == member["id"]

        # Decree PDF download works.
        r_pdf = client.get(f"/members/{member['id']}/decree.pdf")
        assert r_pdf.status_code == 200
        assert r_pdf.headers["content-type"] == "application/pdf"
        assert r_pdf.content[:4] == b"%PDF"

        # Registering again with the same account -> 409.
        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        r_again = client.post("/members/register", headers=headers, json=body)
        assert r_again.status_code == 409, r_again.text
