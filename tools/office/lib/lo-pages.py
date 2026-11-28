# Chạy bằng Python đi kèm LibreOffice (program/python.exe), KHÔNG cần Python cài riêng.
# Mở một file .docx bằng LibreOffice (ẩn), in JSON: số trang và trang của từng heading (đoạn có outline level > 0).
# Dùng bởi lib/lo-pages.mjs để điền sẵn số trang vào mục lục của báo cáo.
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

import uno
from com.sun.star.beans import PropertyValue


def prop(name, value):
    p = PropertyValue()
    p.Name = name
    p.Value = value
    return p


def main(docx, soffice):
    profile = tempfile.mkdtemp(prefix="lo-pages-")
    port = 2002 + os.getpid() % 1000
    proc = subprocess.Popen([
        soffice, "--headless", "--invisible", "--nologo", "--norestore",
        "-env:UserInstallation=" + uno.systemPathToFileUrl(profile),
        "--accept=socket,host=127.0.0.1,port=%d;urp;" % port,
    ])
    try:
        local = uno.getComponentContext()
        resolver = local.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", local)
        ctx = None
        for _ in range(120):
            try:
                ctx = resolver.resolve("uno:socket,host=127.0.0.1,port=%d;urp;StarOffice.ComponentContext" % port)
                break
            except Exception:
                time.sleep(0.5)
        if ctx is None:
            raise RuntimeError("Không kết nối được LibreOffice")
        desktop = ctx.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", ctx)
        doc = desktop.loadComponentFromURL(uno.systemPathToFileUrl(os.path.abspath(docx)), "_blank", 0, (prop("Hidden", True),))
        try:
            vc = doc.getCurrentController().getViewCursor()
            heads = []
            en = doc.getText().createEnumeration()
            while en.hasMoreElements():
                el = en.nextElement()
                if not el.supportsService("com.sun.star.text.Paragraph"):
                    continue
                if el.OutlineLevel > 0 and el.getString().strip():
                    vc.gotoRange(el.getStart(), False)
                    heads.append({"level": el.OutlineLevel, "text": el.getString(), "page": vc.getPage()})
            vc.jumpToLastPage()
            print(json.dumps({"pages": vc.getPage(), "headings": heads}, ensure_ascii=False))
        finally:
            doc.close(True)
        try:
            desktop.terminate()
        except Exception:
            pass
    finally:
        try:
            proc.wait(timeout=20)
        except Exception:
            proc.kill()
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1], sys.argv[2])
