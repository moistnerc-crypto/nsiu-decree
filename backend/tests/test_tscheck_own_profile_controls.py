"""Criterion: Own-profile-only controls — daily pledge, motto (>=25%), directive submission."""

import os

from pymongo import MongoClient

from .conftest import JESTER_A_USER_ID, account_lock, fresh_token_for


def _delete_member(member_id: str) -> None:
    mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    mc[os.environ.get("DB_NAME", "app")]["members"].delete_one({"id": member_id})
    mc.close()


def test_pledge_motto_and_directive_submission(client):
    with account_lock(JESTER_A_USER_ID):
        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}

        # Clean slate: remove any residue from a previous interrupted run.
        me = client.get("/me", headers=headers).json()
        if me.get("member"):
            _delete_member(me["member"]["id"])

        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        r = client.post("/members/register", headers=headers,
                         json={"name": "tscheck-own-controls", "pledge": "Testing own controls."})
        assert r.status_code == 200, r.text
        member = r.json()
        member_id = member["id"]
        assert member["loyalty_score"] == 50.0

        try:
            # Daily Pledge: +2%.
            token = fresh_token_for(JESTER_A_USER_ID)
            r_pledge = client.post("/me/pledge", headers={"Authorization": f"Bearer {token}"})
            assert r_pledge.status_code == 200, r_pledge.text
            assert r_pledge.json()["member"]["loyalty_score"] == 52.0

            # Second pledge same day -> 429.
            token = fresh_token_for(JESTER_A_USER_ID)
            r_pledge2 = client.post("/me/pledge", headers={"Authorization": f"Bearer {token}"})
            assert r_pledge2.status_code == 429, r_pledge2.text

            # Motto allowed at >=25% (we're at 52%).
            token = fresh_token_for(JESTER_A_USER_ID)
            r_motto = client.put("/me/motto", headers={"Authorization": f"Bearer {token}"},
                                  json={"motto": "tscheck motto of valor"})
            assert r_motto.status_code == 200, r_motto.text
            assert r_motto.json()["member"]["motto"] == "tscheck motto of valor"

            # Motto publicly visible on the member list.
            pub = client.get("/members").json()
            pub_member = next(m for m in pub if m["id"] == member_id)
            assert pub_member["motto"] == "tscheck motto of valor"

            # Submit a directive proof -> pending item appears.
            token = fresh_token_for(JESTER_A_USER_ID)
            r_dir = client.post("/me/directives", headers={"Authorization": f"Bearer {token}"},
                                 json={"note": "tscheck proof of directive completion"})
            assert r_dir.status_code == 200, r_dir.text
            dirs = r_dir.json()["directives"]
            assert any(d["note"] == "tscheck proof of directive completion" and d["status"] == "pending" for d in dirs)
        finally:
            _delete_member(member_id)


def test_motto_rejected_below_threshold(client):
    """A freshly registered member sits at 50% (>=25), so to prove the gate we drop loyalty via
    council then attempt the motto write."""
    with account_lock(JESTER_A_USER_ID):
        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        me = client.get("/me", headers=headers).json()
        if me.get("member"):
            _delete_member(me["member"]["id"])

        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        r = client.post("/members/register", headers=headers,
                         json={"name": "tscheck-motto-gate", "pledge": "Testing motto gate."})
        member = r.json()
        member_id = member["id"]
        try:
            client.patch(f"/council/members/{member_id}", json={"code": "122310", "loyalty_score": 10})
            token = fresh_token_for(JESTER_A_USER_ID)
            r_motto = client.put("/me/motto", headers={"Authorization": f"Bearer {token}"},
                                  json={"motto": "should not save"})
            assert r_motto.status_code == 403, r_motto.text
        finally:
            _delete_member(member_id)
