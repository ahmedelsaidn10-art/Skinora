"""Shared API and application errors."""


class ApiError(Exception):
    def __init__(self, message, code="request_failed", status_code=400):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
