"""One table drives both the Blender bake materials and the web viewer.
color is sRGB hex (multiplies map), scale is metres per texture tile."""
T = "textures/"
def tex(name, scale, src=None, **k):
    src = src or name
    return dict(map=T+name+"_diff.jpg", nor=T+src+"_nor.jpg", rgh=T+src+"_rough.jpg", scale=scale, **k)

MATS = {
    # room
    "spc":        tex("oakfloor", 2.0, "laminate_floor_02", color="#ffffff", rough=.75, nscale=.5),
    "wall_in":    dict(color="#efe4c4", rough=.85, nor=T+"white_plaster_02_nor.jpg", scale=2.0, nscale=.12),
    "ceiling":    dict(color="#f3ecd8", rough=.95),
    "skirting":   dict(color="#efe8d6", rough=.5),
    "frame":      tex("teak", 1.6, "laminate_floor_03", color="#ffffff", rough=.55, nscale=.2),
    "bathfloor":  tex("bathplank", 1.6, "laminate_floor_03", color="#ffffff", rough=.45, nscale=.3),
    "tile":       dict(color="#f2f4f4", rough=.12),
    "trim":       dict(color="#a77b4f", rough=.4),
    "ceramic":    dict(color="#f7f7f5", rough=.08),
    "bathwood":   tex("oaklight", 1.4, "laminate_floor_02", color="#fff0dc", rough=.5, nscale=.2),
    "bathdoor":   tex("oaklight", 2.0, "laminate_floor_02", color="#dcc6b4", rough=.55, nscale=.2),
    "doorframe":  dict(color="#8b7468", rough=.5),
    "white":      dict(color="#f4f3ef", rough=.45),
    "counter":    tex("worktop", 1.6, "laminate_floor_03", color="#ffffff", rough=.45, nscale=.2),
    "fridge":     dict(color="#b9b3a4", rough=.35, metal=.7),
    "black":      dict(color="#17171a", rough=.35),
    "screen":     dict(color="#060709", rough=.08),
    "steel":      dict(color="#c9cbcc", rough=.22, metal=1),
    "brass":      dict(color="#b98a3a", rough=.28, metal=1),
    "mirror":     dict(color="#dfe5e6", rough=.03, metal=1),
    "oak":        tex("oaklight", 1.6, "laminate_floor_02", color="#ffffff", rough=.55, nscale=.25),
    "sofa":       dict(color="#cdbfa6", rough=.95, nor=T+"rough_linen_nor.jpg", scale=.35, nscale=.8),
    "poang":      dict(color="#d3c6af", rough=.95, nor=T+"rough_linen_nor.jpg", scale=.25, nscale=.9),
    "beige":      dict(color="#d3c5ac", rough=.9, nor=T+"rough_linen_nor.jpg", scale=.3, nscale=.6),
    "birch":      dict(color="#e3c9a0", rough=.4),
    "honey":      tex("honey", 1.4, "laminate_floor_02", color="#ffffff", rough=.35, nscale=.2),
    "slat":       tex("ashlight", 1.2, "laminate_floor_02", color="#fff4e4", rough=.55, nscale=.2),
    "slatbase":   tex("ashlight", 1.2, "laminate_floor_02", color="#e6d5bd", rough=.6, nscale=.2),
    "baseboard":  tex("ashlight", 1.4, "laminate_floor_02", color="#fff2e2", rough=.45, nscale=.2),
    "baseboard_out": tex("teak", 1.0, "laminate_floor_03", color="#7c443c", rough=.15, nscale=.1),
    "curtain":    dict(color="#e9dfca", rough=.95, nor=T+"rough_linen_nor.jpg", scale=.4, nscale=.5, double=True),
    "blind":      tex("oaklight", 1.4, "laminate_floor_02", color="#f3d6b0", rough=.6, nscale=.1),
    # outside
    "wall_out":   dict(color="#cfb988", rough=.6, nor=T+"white_plaster_02_nor.jpg", scale=2.0, nscale=.15),
    "steelpaint": dict(color="#ad672f", rough=.32),
    "deck":       dict(map=T+"deckboard_diff.jpg", nor=T+"deckboard_nor.jpg", color="#ffffff", rough=.32, scale=2.0, nscale=.8),
    "tread":      dict(color="#a45824", rough=.35),
    "soffit":     tex("soffit", 2.0, "laminate_floor_02", color="#ffffff", rough=.6, nscale=.2),
    "fascia":     dict(color="#dccdaa", rough=.5),
    "roof":       dict(color="#8b9399", rough=.35, metal=.35),
    "flashing":   dict(color="#6d8493", rough=.35, metal=.3),
    "concrete":   dict(color="#a8a59d", rough=.95),
    "ground":     tex("gravel", 1.6, "gravel_floor_02", color="#ffffff", rough=1, nscale=1, map2=T+"grass_diff.jpg", scale2=2.2),
    # see-through or lit, never baked
    "glass":      dict(color="#cfe6dc", rough=.02, glass=.12),
    "lampglass":  dict(color="#ffffff", rough=.02, glass=.16),
    "frosted":    dict(color="#eef3ee", rough=.6, glass=.75),
    "opal":       dict(color="#fff6e6", rough=.4, emit="pendant"),
    "sheer":      dict(color="#f6f2e8", rough=.9, sheer=.45),
    "tube":       dict(color="#fff2dc", rough=.4, emit="deck"),
    "strip":      dict(color="#fff0d8", rough=.4, emit="cove"),
}
