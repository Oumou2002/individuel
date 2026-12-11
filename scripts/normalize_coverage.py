"""Normalize Python coverage paths for both independently tested services."""
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]


def normalize(service):
    app = ROOT / service / "app"
    source = ROOT / service / "coverage.xml"
    output = ROOT / service / "sonar-coverage.xml"
    report = ET.parse(source)
    document = report.getroot()
    prefix = f"{service}/app/"
    for entry in document.iter("class"):
        name = entry.attrib["filename"].replace("\\", "/")
        if f"/{prefix}" in name:
            name = name.split(f"/{prefix}", 1)[1]
        elif name.startswith(prefix):
            name = name[len(prefix):]
        elif name.startswith("app/"):
            name = name[len("app/"):]
        target = (app / name).resolve()
        if not target.is_relative_to(app) or not target.is_file():
            raise ValueError(f"Unresolved coverage source: {name}")
        entry.set("filename", target.relative_to(app).as_posix())
    sources = document.find("sources")
    if sources is None:
        sources = ET.SubElement(document, "sources")
    sources.clear()
    ET.SubElement(sources, "source").text = f"{service}/app"
    report.write(output, encoding="utf-8", xml_declaration=True)
    print(f"Coverage report ready: {output.relative_to(ROOT)}")


if __name__ == "__main__":
    for service in ("backend", "catalogue", "notifications"):
        normalize(service)
