"""Criterion: Loyalty Index — council can set a member's loyalty 0-100, reflected publicly."""

import os

from pymongo import MongoClient

from .conftest import JESTER_A_USER_ID, account_lock, fresh_token_for


def _delete_member(member_id: str) -> None:
    mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    mc[os.environ.get("DB_NAME", "app")]["members"].delete_one({"id": member_id})
    mc.close()


def test_council_sets_loyalty_score_reflected_publicly(client):
    with account_lock(JESTER_A_USER_ID):
        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        me = client.get("/me", headers=headers).json()
        if me.get("member"):
            _delete_member(me["member"]["id"])

        token = fresh_token_for(JESTER_A_USER_ID)
        headers = {"Authorization": f"Bearer {token}"}
        r = client.post("/members/register", headers=headers,
                         json={"name": "tscheck-loyalty-slider", "pledge": "Testing loyalty slider."})
        member = r.json()
        member_id = member["id"]
        try:
            r_patch = client.patch(f"/council/members/{member_id}", json={"code": "122310", "loyalty_score": 73})
            assert r_patch.status_code == 200, r_patch.text
            assert r_patch.json()["loyalty_score"] == 73.0

            pub = client.get("/members").json()
            pub_member = next(m for m in pub if m["id"] == member_id)
            assert pub_member["loyalty_score"] == 73.0

            # Out-of-range values are rejected by validation (0-100).
            r_over = client.patch(f"/council/members/{member_id}", json={"code": "122310", "loyalty_score": 150})
            assert r_over.status_code == 422

            # In-range edge value (100) is accepted.
            r_max = client.patch(f"/council/members/{member_id}", json={"code": "122310", "loyalty_score": 100})
            assert r_max.status_code == 200
            assert r_max.json()["loyalty_score"] == 100.0

            # Wrong council code rejected.
            r_bad = client.patch(f"/council/members/{member_id}", json={"code": "000000", "loyalty_score": 10})
            assert r_bad.status_code == 401, r_bad.text
        finally:
            _delete_member(member_id)
