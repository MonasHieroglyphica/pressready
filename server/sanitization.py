"""Allow semantic manuscript HTML; never allow executable or fetched content."""

import re
from urllib.parse import urlsplit

import nh3
import tinycss2
from bs4 import BeautifulSoup
from fastapi import HTTPException

TAGS = set("p div span section h1 h2 h3 h4 h5 h6 strong em b i u s del ins sup sub a br hr blockquote pre code ul ol li dl dt dd table caption thead tbody tfoot tr th td img figure figcaption abbr cite q small".split())
ATTRS = {"*": {"id", "title", "lang", "dir", "role", "data-caption", "data-credit", "data-asset-id", "style"}, "a": {"href"},
         "img": {"src", "alt", "width", "height"}, "td": {"colspan", "rowspan"},
         "th": {"colspan", "rowspan", "scope"}, "ol": {"start", "type"}, "li": {"value"}}
ASSET = re.compile(r"^/api/assets/([a-f0-9]{32})$")


def clean_html(value):
    warnings = []
    soup = BeautifulSoup(value, "html.parser")
    for node in list(soup.find_all(True)):
        if node.name not in TAGS:
            warnings.append(f"Unsupported HTML element removed: {node.name}")
        permitted = ATTRS.get("*", set()) | ATTRS.get(node.name, set())
        if any(attr not in permitted for attr in node.attrs):
            warnings.append(f"Unsupported attributes removed from {node.name}")
        if node.get("style"):
            safe_styles = []
            for declaration in tinycss2.parse_declaration_list(node["style"], skip_comments=True, skip_whitespace=True):
                if declaration.type == "declaration" and declaration.lower_name == "text-align":
                    value = tinycss2.serialize(declaration.value).strip().lower()
                    if value in {"left", "right", "center", "justify", "start", "end"}:
                        safe_styles.append("text-align: " + value)
                        continue
                warnings.append("Unsupported CSS removed; only text-align is permitted")
            if safe_styles:
                node["style"] = "; ".join(safe_styles)
            else:
                del node["style"]
        if node.name == "img" and not ASSET.fullmatch(str(node.get("src", ""))):
            warnings.append("Untrusted image URL removed; import the image as a private asset")
            node["src"] = ""
        if node.name == "a" and node.get("href"):
            href = node["href"]
            try:
                safe_link = href.startswith("#") or urlsplit(href).scheme.lower() in {"https", "http", "mailto"}
            except ValueError:
                safe_link = False
            if not safe_link:
                warnings.append("Unsafe link destination removed")
                del node["href"]
        for attr in ("width", "height", "colspan", "rowspan", "start", "value"):
            if attr in node.attrs and not re.fullmatch(r"[0-9]{1,5}", str(node[attr])):
                warnings.append(f"Invalid {attr} attribute removed")
                del node[attr]
    result = nh3.clean(str(soup), tags=TAGS, attributes=ATTRS,
                       url_schemes={"https", "http", "mailto"}, link_rel=None,
                       filter_style_properties={"text-align"},
                       clean_content_tags={"script", "style", "iframe", "object", "svg", "math"})
    return result, list(dict.fromkeys(warnings))


def sanitize_project(project, store):
    source_ids = {source["id"] for source in project["sources"]}
    for section in project["sections"]:
        if section.get("sourceId") and section["sourceId"] not in source_ids:
            raise HTTPException(422, "Section references an unknown source")
        section["html"], warnings = clean_html(section["html"])
        for image in BeautifulSoup(section["html"], "html.parser").find_all("img"):
            match = ASSET.fullmatch(image.get("src", ""))
            if match:
                asset = store.blob(match[1], project["id"])
                if asset["role"] != "asset":
                    raise HTTPException(422, "Image does not reference an image asset")
        for message in warnings:
            issue = {"level": "warning", "code": "sanitized-html", "sectionId": section["id"], "message": message}
            if issue not in project["issues"]:
                project["issues"].append(issue)
    return project
