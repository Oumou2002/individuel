"""Make pytest coverage portable between the CI runner and local SonarScanner."""
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "backend" / "app"
SOURCE = ROOT / "backend" / "coverage.xml"
OUTPUT = ROOT / "backend" / "sonar-coverage.xml"


def main():
    report = ET.parse(SOURCE)
    document = report.getroot()
    for entry in document.iter("class"):
        name = entry.attrib["filename"].replace("\\", "/")
        if "/backend/app/" in name:
            name = name.split("/backend/app/", 1)[1]
        elif name.startswith("backend/app/"):
            name = name[len("backend/app/"):]
        elif name.startswith("app/"):
            name = name[len("app/"):]
        target = (APP / name).resolve()
        if not target.is_relative_to(APP) or not target.is_file():
            raise ValueError(f"Unresolved coverage source: {name}")
        entry.set("filename", target.relative_to(APP).as_posix())
    sources = document.find("sources")
    if sources is None:
        sources = ET.SubElement(document, "sources")
    sources.clear()
    ET.SubElement(sources, "source").text = "backend/app"
    report.write(OUTPUT, encoding="utf-8", xml_declaration=True)
    print(f"Coverage report ready: {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
