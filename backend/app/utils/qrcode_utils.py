# app/utils/qrcode_utils.py

import qrcode
import os
from pathlib import Path
from app.config import QR_OUTPUT_DIR

# Folder ensure
Path(QR_OUTPUT_DIR).mkdir(parents=True, exist_ok=True)

def generate_qr_file(number: int, lat: float = None, lng: float = None):
    """
    Very simple QR: it only contains the checkpoint number as text.
    Example QR content: "8"
    """

    data = str(number)              # 👉 QR ke ander yahi text save hoga

    filename = f"cp_{number}.png"
    outpath = os.path.join(QR_OUTPUT_DIR, filename)

    qr = qrcode.QRCode(
        version=2,                               # small but reliable
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4
    )

    qr.add_data(data)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")
    img.save(outpath)

    relative_path = f"static/qrcodes/{filename}"
    return relative_path, data        # data = checkpoint number (string)
