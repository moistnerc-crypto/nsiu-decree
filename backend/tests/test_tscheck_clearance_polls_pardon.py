"""Criterion: Clearance matrix gates (vote >=50%), and Royal Pardon (>=75% pardons <40% up to 40%)."""

import os

from pymongo import MongoClient

from .conftest import JESTER_A_USER_ID, JESTER_B_USER_ID, account_lock, fresh_token_for


def _delete_member(member_id: str) -> None:
    mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    mc[os.environ.get("DB_NAME", "app")]["members"].delete_one({"id": member_id})
    mc.close()


def _delete_poll(poll_id: str) -> None:
    mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    mc[os.environ.get("DB_NAME", "app")]["polls"].delete_one({"id": poll_id})
    mc.close()


def _fresh_member(client, user_id, name):
    token = fresh_token_for(user_id)
    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/me", headers=headers).json()
    if me.get("member"):
        _delete_member(me["member"]["id"])
    token = fresh_token_for(user_id)
    headers = {"Authorization": f"Bearer {token}"}
    r = client.post("/members/register", headers=headers, json={"name": name, "pledge": "Testing clearance."})
    assert r.status_code == 200, r.text
    return r.json()


def test_poll_voting_requires_50_percent_loyalty(client):
    # Lock order A-then-B everywhere in this file to avoid deadlock with other locking tests.
    with account_lock(JESTER_A_USER_ID), account_lock(JESTER_B_USER_ID):
        low = _fresh_member(client, JESTER_A_USER_ID, "tscheck-voter-low")
        high = _fresh_member(client, JESTER_B_USER_ID, "tscheck-voter-high")
        try:
            client.patch(f"/council/members/{low['id']}", json={"code": "122310", "loyalty_score": 20})
            client.patch(f"/council/members/{high['id']}", json={"code": "122310", "loyalty_score": 55})

            r_poll = client.post("/council/polls", json={"code": "122310", "question": "tscheck poll: snack choice?",
                                                           "options": ["A", "B"]})
            assert r_poll.status_code == 200, r_poll.text
            poll = r_poll.json()
            opt_id = poll["options"][0]["id"]

            try:
                token_low = fresh_token_for(JESTER_A_USER_ID)
                r_vote_low = client.post(f"/me/polls/{poll['id']}/vote", headers={"Authorization": f"Bearer {token_low}"},
                                          json={"option_id": opt_id})
                assert r_vote_low.status_code == 403, r_vote_low.text

                token_high = fresh_token_for(JESTER_B_USER_ID)
                r_vote_high = client.post(f"/me/polls/{poll['id']}/vote", headers={"Authorization": f"Bearer {token_high}"},
                                           json={"option_id": opt_id})
                assert r_vote_high.status_code == 200, r_vote_high.text
                assert r_vote_high.json()["total_votes"] == 1

                # Second vote by the same member -> 409.
                token_high2 = fresh_token_for(JESTER_B_USER_ID)
                r_vote_again = client.post(f"/me/polls/{poll['id']}/vote", headers={"Authorization": f"Bearer {token_high2}"},
                                            json={"option_id": opt_id})
                assert r_vote_again.status_code == 409, r_vote_again.text
            finally:
                _delete_poll(poll["id"])
        finally:
            _delete_member(low["id"])
            _delete_member(high["id"])


def test_royal_pardon_restores_scrutinized_member_to_40(client):
    with account_lock(JESTER_A_USER_ID), account_lock(JESTER_B_USER_ID):
        pardoner = _fresh_member(client, JESTER_A_USER_ID, "tscheck-pardoner")
        target = _fresh_member(client, JESTER_B_USER_ID, "tscheck-pardon-target")
        dispatch_id = None
        try:
            client.patch(f"/council/members/{pardoner['id']}", json={"code": "122310", "loyalty_score": 80})
            client.patch(f"/council/members/{target['id']}", json={"code": "122310", "loyalty_score": 15})

            token = fresh_token_for(JESTER_A_USER_ID)
            r_pardon = client.post("/me/pardon", headers={"Authorization": f"Bearer {token}"},
                                    json={"target_id": target["id"]})
            assert r_pardon.status_code == 200, r_pardon.text
            assert r_pardon.json()["loyalty_score"] == 40.0

            # Second pardon same day -> 429.
            token2 = fresh_token_for(JESTER_A_USER_ID)
            client.patch(f"/council/members/{target['id']}", json={"code": "122310", "loyalty_score": 15})
            r_pardon2 = client.post("/me/pardon", headers={"Authorization": f"Bearer {token2}"},
                                     json={"target_id": target["id"]})
            assert r_pardon2.status_code == 429, r_pardon2.text

            # A pardon auto-posts a Gazette dispatch.
            gazette = client.get("/gazette").json()
            dispatch = next((d for d in gazette if "Royal Pardon Granted" in d["headline"] and target["name"] in d["headline"]), None)
            assert dispatch is not None
            dispatch_id = dispatch["id"]
        finally:
            if dispatch_id:
                mc = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
                mc[os.environ.get("DB_NAME", "app")]["dispatches"].delete_one({"id": dispatch_id})
                mc.close()
            _delete_member(pardoner["id"])
            _delete_member(target["id"])
