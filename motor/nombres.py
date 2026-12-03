NOMBRES = {"capi": "Capi", "zapi": "Zapi", "nube": "Nube", "glup": "Glup", "luma": "Luma", "champi": "Champi", "bolo": "Bolo", "bit": "Bit"}


def nombre(clave):
    return NOMBRES.get(str(clave or "").lower())
