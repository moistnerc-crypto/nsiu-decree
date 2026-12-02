"""Criterion: Directive approval flow — approve gives +10% (capped), can't approve twice; reject marks rejected."""

import os

from pymongo import MongoClient

from .conftest import JESTER_A_USER_ID, account_lock, fresh_token_for


def _delete_member(member_id: str) -> None:
    mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    mc[os.environ.get("DB_NAME", "app")]["members"].delete_one({"id": member_id})
    mc.close()


def _fresh_member(client, name):
    token = fresh_token_for(JESTER_A_USER_ID)
    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/me", headers=headers).json()
    if me.get("member"):
        _delete_member(me["member"]["id"])
    token = fresh_token_for(JESTER_A_USER_ID)
    headers = {"Authorization": f"Bearer {token}"}
    r = client.post("/members/register", headers=headers, json={"name": name, "pledge": "Testing directives."})
    assert r.status_code == 200, r.text
    return r.json()


def test_directive_approve_grants_loyalty_and_is_single_shot(client):
    with account_lock(JESTER_A_USER_ID):
        member = _fresh_member(client, "tscheck-directive-approve")
        member_id = member["id"]
        try:
            token = fresh_token_for(JESTER_A_USER_ID)
            r_dir = client.post("/me/directives", headers={"Authorization": f"Bearer {token}"},
                                 json={"note": "tscheck directive to approve"})
            assert r_dir.status_code == 200, r_dir.text
            directive_id = r_dir.json()["directives"][0]["id"]

            # Appears in Council's pending list.
            r_list = client.post("/council/directives/list", json={"code": "122310"})
            assert any(d["id"] == directive_id and d["status"] == "pending" for d in r_list.json())

            r_approve = client.post(f"/council/directives/{directive_id}/approve", json={"code": "122310"})
            assert r_approve.status_code == 200, r_approve.text
            assert r_approve.json()["status"] == "approved"

            pub = client.get("/members").json()
            pub_member = next(m for m in pub if m["id"] == member_id)
            assert pub_member["loyalty_score"] == 60.0  # 50 + 10

            # Approving again -> 409.
            r_approve2 = client.post(f"/council/directives/{directive_id}/approve", json={"code": "122310"})
            assert r_approve2.status_code == 409, r_approve2.text

            # Member sees approved status in their dossier.
            token = fresh_token_for(JESTER_A_USER_ID)
            me_after = client.get("/me", headers={"Authorization": f"Bearer {token}"}).json()
            assert any(d["id"] == directive_id and d["status"] == "approved" for d in me_after["directives"])
        finally:
            _delete_member(member_id)


def test_directive_reject_marks_rejected(client):
    with account_lock(JESTER_A_USER_ID):
        member = _fresh_member(client, "tscheck-directive-reject")
        member_id = member["id"]
        try:
            token = fresh_token_for(JESTER_A_USER_ID)
            r_dir = client.post("/me/directives", headers={"Authorization": f"Bearer {token}"},
                                 json={"note": "tscheck directive to reject"})
            directive_id = r_dir.json()["directives"][0]["id"]

            r_reject = client.post(f"/council/directives/{directive_id}/reject", json={"code": "122310"})
            assert r_reject.status_code == 200, r_reject.text
            assert r_reject.json()["status"] == "rejected"

            # Loyalty unaffected by rejection.
            pub = client.get("/members").json()
            pub_member = next(m for m in pub if m["id"] == member_id)
            assert pub_member["loyalty_score"] == 50.0
        finally:
            _delete_member(member_id)
