"""Consistent JSON response helpers."""

from flask import jsonify


def success_response(message, data=None, status_code=200):
    return jsonify({"success": True, "message": message, "data": data or {}}), status_code


def error_response(message, code="request_failed", status_code=400):
    return jsonify({"success": False, "message": message, "error": {"code": code}}), status_code
