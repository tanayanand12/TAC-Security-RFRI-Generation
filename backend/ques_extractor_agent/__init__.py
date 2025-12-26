"""Utilities for configuring logging within the ques_extractor_agent package."""

import logging

_PACKAGE_LOGGER_NAME = "ques_extractor_agent"

# Attach a NullHandler so importing the package never configures global logging.
logging.getLogger(_PACKAGE_LOGGER_NAME).addHandler(logging.NullHandler())


def get_logger(name: str | None = None) -> logging.Logger:
    """
    Return a namespaced logger for this package.

    Consumers can still configure handlers and levels on their end,
    but every module inside the package uses this helper to ensure
    consistent naming.
    """
    qualified_name = name or _PACKAGE_LOGGER_NAME
    return logging.getLogger(qualified_name)


__all__ = ["get_logger"]
