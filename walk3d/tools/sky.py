"""One sky for both the bake and the viewer: blue with broken cloud, sun disc cut
(the sun is its own lamp), a little less blue, lifted to daylight strength."""
import cv2, os, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
b = cv2.imread(os.path.join(A, "assets/hdri/kloofendal_48d_partly_cloudy_puresky.hdr"), cv2.IMREAD_ANYDEPTH | cv2.IMREAD_COLOR)
b = np.minimum(b, np.float32(4)); g = (b@np.array([.0722, .7152, .2126], np.float32))[..., None]
b = (g+(b-g)*.68)*np.float32(2)
cv2.imwrite(os.path.join(A, "assets/hdri/sky.hdr"), b)
# the page gets a small picture of it: value = pixel^2 * 8
from PIL import Image
q = np.sqrt(np.clip(b[..., ::-1]/8, 0, 1))*255+np.random.default_rng(1).uniform(-.5, .5, b.shape)
Image.fromarray(np.clip(q.round(), 0, 255).astype(np.uint8)).save(os.path.join(A, "web/data/sky.webp"), quality=96, method=6)
