import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const DURATION = 800;
const EASING = "cubic-bezier(0.45, 0, 0.15, 1)";

const STYLES = `
.sg{ display:grid; grid-template-columns:96px minmax(0,1fr); gap:16px; align-items:start; }
.sg-rail-col{ display:flex; flex-direction:column; gap:12px; max-height:560px; min-height:0; }
.sg-thumbs{ display:flex; flex-direction:column; gap:12px; min-height:0; overflow-y:auto; scrollbar-width:thin; padding-right:2px; }
.sg-extra{ display:flex; flex-direction:column; gap:12px; flex-shrink:0; }
.sg-thumb{ width:100%; aspect-ratio:1; flex-shrink:0; padding:8px; border:1px solid #e5e7eb; border-radius:16px; background:#fff; cursor:pointer; transition:border-color 150ms ease, box-shadow 150ms ease; }
.sg-thumb:hover{ border-color:#d1d5db; }
.sg-thumb--active{ border:2px solid #0f172a; box-shadow:0 1px 2px rgb(0 0 0 / .08); }
.sg-thumb--active:hover{ border-color:#0f172a; }
.sg-stage{ position:relative; background:#fff; border-radius:24px; padding:64px 20px 56px; height:560px; overflow:hidden; user-select:none; }
.sg-zoom-wrap{ position:relative; width:100%; height:100%; display:flex; align-items:center; justify-content:center; overflow:hidden; border-radius:16px; }
.sg-img{ display:block; width:100%; height:100%; object-fit:contain; }
.sg-img-zoom{ transition:transform 150ms ease-out; cursor:zoom-in; }
.sg-tl{ position:absolute; top:20px; left:20px; z-index:2; pointer-events:none; }
.sg-tr{ position:absolute; top:16px; right:16px; z-index:2; display:flex; gap:8px; align-items:center; }
.sg-bl{ position:absolute; bottom:20px; left:20px; z-index:2; pointer-events:none; }
.sg-br{ position:absolute; bottom:20px; right:20px; z-index:2; pointer-events:none; }
.sg-counter{ display:inline-flex; align-items:center; padding:6px 12px; border-radius:9999px; background:#f3f4f6; color:#374151; font-size:12px; font-weight:600; font-variant-numeric:tabular-nums; }
.sg-arrow{ position:absolute; top:50%; transform:translateY(-50%); width:44px; height:44px; border-radius:9999px; border:1px solid #e7e5e4; background:rgb(255 255 255 / .92); box-shadow:0 4px 12px rgb(0 0 0 / .08); display:flex; align-items:center; justify-content:center; color:#44403c; font-size:22px; line-height:1; cursor:pointer; z-index:3; transition:background-color 150ms ease, color 150ms ease; }
.sg-arrow:hover{ background:#fff; color:#000; }
.sg-prev{ left:12px; } .sg-next{ right:12px; }
.sg-video-wrap{ position:relative; width:100%; height:100%; display:flex; align-items:center; justify-content:center; padding:8px; }
.sg-video-close{ position:absolute; top:8px; right:8px; z-index:4; min-width:44px; min-height:44px; padding:0 12px; border-radius:9999px; border:1px solid rgb(255 255 255 / .22); background:rgb(15 15 15 / .78); color:#fff; font-size:12px; font-weight:600; display:inline-flex; align-items:center; justify-content:center; gap:6px; cursor:pointer; backdrop-filter:blur(6px); transition:background-color 150ms ease; }
.sg-video-close:hover{ background:rgb(0 0 0 / .95); }
@media (max-width:1023px){
  .sg{ grid-template-columns:minmax(0,1fr); gap:12px; }
  .sg-stage{ order:-1; height:360px; padding:52px 12px 48px; }
  .sg-rail-col{ flex-direction:row; align-items:center; gap:12px; max-height:none; overflow-x:auto; overflow-y:visible; padding-bottom:4px; }
  .sg-thumbs{ flex-direction:row; gap:12px; overflow:visible; padding-right:0; flex-shrink:0; }
  .sg-extra{ flex-direction:row; gap:12px; flex-shrink:0; }
  .sg-thumb{ width:80px; height:80px; padding:8px; border-radius:16px; }
  .sg-tl{ top:14px; left:14px; } .sg-tr{ top:12px; right:12px; } .sg-bl{ bottom:12px; left:14px; } .sg-br{ bottom:12px; right:12px; }
  .sg-counter{ padding:4px 10px; font-size:11px; }
  .sg-prev{ left:8px; } .sg-next{ right:8px; }
}
`;

function Gallery({
  images,
  alt,
  topLeft,
  topRight,
  bottomRight,
  railExtra,
  videoContent,
  isVideoActive = false,
  onCloseVideo,
  onImageChange,
  onMainImageClick,
}) {
  const [main, setMain] = useState(0);
  const [flying, setFlying] = useState(null); // index of the incoming image in flight
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const railColRef = useRef(null);
  const thumbsRef = useRef(null);
  const mainRef = useRef(null);
  const thumbRefs = useRef({});
  const ghosts = useRef([]);
  const busy = useRef(false);
  const alive = useRef(true);
  const touchStartXRef = useRef(null);

  const removeGhosts = () => {
    ghosts.current.forEach((g) => g.remove());
    ghosts.current = [];
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      removeGhosts();
    };
  }, []);

  useEffect(() => {
    if (isVideoActive) {
      setIsZoomed(false);
    }
  }, [isVideoActive]);

  // Scroll only the rail container (never the page) so target thumbnail is visible before measuring
  const ensureThumbVisible = (index) => {
    const thumbImg = thumbRefs.current[index];
    const thumbBtn = thumbImg?.closest?.("button") || thumbImg;
    if (!thumbBtn) return;

    const vBox = thumbsRef.current;
    if (vBox && vBox.scrollHeight > vBox.clientHeight + 1) {
      const boxRect = vBox.getBoundingClientRect();
      const itemRect = thumbBtn.getBoundingClientRect();
      if (itemRect.top < boxRect.top) {
        vBox.scrollTop -= boxRect.top - itemRect.top;
      } else if (itemRect.bottom > boxRect.bottom) {
        vBox.scrollTop += itemRect.bottom - boxRect.bottom;
      }
    }

    const hBox = railColRef.current;
    if (hBox && hBox.scrollWidth > hBox.clientWidth + 1) {
      const boxRect = hBox.getBoundingClientRect();
      const itemRect = thumbBtn.getBoundingClientRect();
      if (itemRect.left < boxRect.left) {
        hBox.scrollLeft -= boxRect.left - itemRect.left;
      } else if (itemRect.right > boxRect.right) {
        hBox.scrollLeft += itemRect.right - boxRect.right;
      }
    }
  };

  // Visible rendered image rect inside an object-fit: contain box (prevents aspect-ratio stretching)
  const getContainedRect = (imgEl) => {
    const r = imgEl.getBoundingClientRect();
    const nw = imgEl.naturalWidth;
    const nh = imgEl.naturalHeight;
    if (!nw || !nh || !r.width || !r.height) {
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    const scale = Math.min(r.width / nw, r.height / nh);
    const width = nw * scale;
    const height = nh * scale;
    return {
      left: r.left + (r.width - width) / 2,
      top: r.top + (r.height - height) / 2,
      width,
      height,
    };
  };

  // Clamp outgoing target rect within visible scrollable rail box if user scrolled away from old main thumb
  const clampRectToRail = (rect) => {
    const vBox = thumbsRef.current;
    const hBox = railColRef.current;
    const activeBox =
      vBox && vBox.scrollHeight > vBox.clientHeight + 1
        ? vBox
        : hBox && hBox.scrollWidth > hBox.clientWidth + 1
        ? hBox
        : null;
    if (!activeBox) return rect;
    const br = activeBox.getBoundingClientRect();
    const top = Math.max(br.top, Math.min(br.bottom - rect.height, rect.top));
    const left = Math.max(br.left, Math.min(br.right - rect.width, rect.left));
    return { left, top, width: rect.width, height: rect.height };
  };

  const toTransform = (rect, baseRect) => {
    const dx = rect.left - baseRect.left;
    const dy = rect.top - baseRect.top;
    const s = baseRect.width > 0 ? rect.width / baseRect.width : 1;
    return `translate3d(${dx}px, ${dy}px, 0) scale(${s})`;
  };

  const createFlyClone = (src, baseRect, initialRect) => {
    const ghost = document.createElement("img");
    ghost.src = src;
    ghost.alt = "";
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${baseRect.left}px`,
      top: `${baseRect.top}px`,
      width: `${baseRect.width}px`,
      height: `${baseRect.height}px`,
      transformOrigin: "top left",
      willChange: "transform",
      transform: toTransform(initialRect, baseRect),
      objectFit: "contain",
      zIndex: 30,
      pointerEvents: "none",
      margin: 0,
      maxWidth: "none",
      visibility: "hidden",
    });
    document.body.appendChild(ghost);
    ghosts.current.push(ghost);
    return ghost;
  };

  const safeDecode = (imgEl) =>
    typeof imgEl.decode === "function" ? imgEl.decode().catch(() => {}) : Promise.resolve();

  const select = async (next, fromArrow = false) => {
    if (busy.current) return;

    if (fromArrow) {
      ensureThumbVisible(next);
    }

    // Clicking any image thumbnail or arrow stops active video without swap animation
    if (isVideoActive) {
      flushSync(() => {
        setIsZoomed(false);
        onCloseVideo?.();
        if (next !== main) {
          setMain(next);
          onImageChange?.(next);
        }
      });
      return;
    }

    if (next === main) return;

    const nextThumb = thumbRefs.current[next];
    const oldThumb = thumbRefs.current[main];

    if (!nextThumb || !oldThumb || !mainRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsZoomed(false);
      setMain(next);
      onImageChange?.(next);
      return;
    }

    busy.current = true;
    try {
      // Reset hover zoom synchronously so mainRef measures unscaled stage dimensions
      flushSync(() => {
        setIsZoomed(false);
      });

      const big = getContainedRect(mainRef.current);
      const smallNew = getContainedRect(nextThumb);
      const smallOld = clampRectToRail(getContainedRect(oldThumb));

      // Place both clones once at the larger (main) rect and animate strictly with transform
      const outBase = big.width >= smallOld.width ? big : smallOld;
      const inBase = big.width >= smallNew.width ? big : smallNew;

      const outClone = createFlyClone(images[main], outBase, big);
      const inClone = createFlyClone(images[next], inBase, smallNew);

      await Promise.all([safeDecode(outClone), safeDecode(inClone)]);
      if (!alive.current) {
        removeGhosts();
        return;
      }

      // Start both transform animations and hide the main image together in the same frame
      const finishedAnimations = await new Promise((resolve) => {
        requestAnimationFrame(() => {
          if (!alive.current) {
            resolve(null);
            return;
          }
          flushSync(() => {
            setFlying(next);
          });
          outClone.style.visibility = "visible";
          inClone.style.visibility = "visible";

          const outAnim = outClone.animate(
            [{ transform: toTransform(big, outBase) }, { transform: toTransform(smallOld, outBase) }],
            { duration: DURATION, easing: EASING, fill: "forwards" },
          );
          const inAnim = inClone.animate(
            [{ transform: toTransform(smallNew, inBase) }, { transform: toTransform(big, inBase) }],
            { duration: DURATION, easing: EASING, fill: "forwards" },
          );
          resolve(Promise.all([outAnim.finished, inAnim.finished]));
        });
      });

      if (!finishedAnimations || !alive.current) {
        removeGhosts();
        return;
      }

      // Show the real main image first, then remove clones on the next frame to prevent flicker
      flushSync(() => {
        setMain(next);
        setFlying(null);
        onImageChange?.(next);
      });
      requestAnimationFrame(() => {
        removeGhosts();
        busy.current = false;
      });
    } catch {
      removeGhosts();
      if (alive.current) {
        setFlying(null);
      }
      busy.current = false;
    }
  };

  const step = (dir) => select((main + dir + images.length) % images.length, true);
  const many = images.length > 1;
  const showZoom = isZoomed && flying === null && !isVideoActive;

  return (
    <div className="sg">
      <style>{STYLES}</style>
      <div ref={railColRef} className="sg-rail-col">
        <div ref={thumbsRef} className="sg-thumbs">
          {images.map((src, i) => {
            const isActive = !isVideoActive && main === i;
            return (
              <button
                key={`${src}-${i}`}
                type="button"
                className={`sg-thumb ${isActive ? "sg-thumb--active" : ""}`}
                onClick={() => select(i, false)}
                aria-label={`Show image ${i + 1}`}
                aria-current={isActive ? "true" : undefined}
              >
                <img
                  ref={(el) => { thumbRefs.current[i] = el; }}
                  className="sg-img"
                  src={src}
                  alt=""
                />
              </button>
            );
          })}
        </div>
        {railExtra && <div className="sg-extra">{railExtra}</div>}
      </div>

      <div
        className="sg-stage"
        onTouchStart={(e) => {
          if (e.touches && e.touches.length === 1) {
            touchStartXRef.current = e.touches[0].clientX;
          }
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current == null || images.length <= 1 || isVideoActive) {
            touchStartXRef.current = null;
            return;
          }
          const endX = e.changedTouches?.[0]?.clientX;
          if (typeof endX === "number") {
            const delta = endX - touchStartXRef.current;
            if (delta < -40) step(1);
            else if (delta > 40) step(-1);
          }
          touchStartXRef.current = null;
        }}
      >
        {topLeft && <div className="sg-tl">{topLeft}</div>}
        {topRight && <div className="sg-tr">{topRight}</div>}

        {isVideoActive && videoContent ? (
          <div className="sg-video-wrap">
            {onCloseVideo && (
              <button
                type="button"
                className="sg-video-close"
                onClick={onCloseVideo}
                aria-label="Close video and return to image"
              >
                <span aria-hidden="true">✕</span>
                <span>Photo</span>
              </button>
            )}
            {videoContent}
          </div>
        ) : (
          <div
            className="sg-zoom-wrap"
            onMouseEnter={() => {
              if (flying !== null || isVideoActive) return;
              if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
                setIsZoomed(true);
              }
            }}
            onMouseLeave={() => setIsZoomed(false)}
            onMouseMove={(e) => {
              if (flying !== null || isVideoActive) return;
              if (!isZoomed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
              const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
              setZoomOrigin({ x, y });
            }}
          >
            <img
              ref={mainRef}
              className={`sg-img ${flying === null ? "sg-img-zoom" : ""}`}
              src={images[main]}
              alt={alt}
              draggable={false}
              onClick={() => {
                if (flying === null && !isVideoActive) {
                  onMainImageClick?.(main);
                }
              }}
              style={{
                visibility: flying === null ? "visible" : "hidden",
                ...(showZoom
                  ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: "scale(1.85)" }
                  : {}),
              }}
            />
          </div>
        )}

        {many && (
          <>
            <button type="button" className="sg-arrow sg-prev" onClick={() => step(-1)} aria-label="Previous image">‹</button>
            <button type="button" className="sg-arrow sg-next" onClick={() => step(1)} aria-label="Next image">›</button>
          </>
        )}

        {!isVideoActive && (
          <div className="sg-bl">
            <span className="sg-counter" aria-label={`Image ${main + 1} of ${images.length}`}>
              {main + 1} / {images.length}
            </span>
          </div>
        )}

        {bottomRight && <div className="sg-br">{bottomRight}</div>}
      </div>
    </div>
  );
}

/* A new set of images (for example another colour) starts fresh. */
export default function ProductSwapGallery({ images = [], alt = "", ...rest }) {
  const list = images.filter(Boolean);
  if (!list.length) return null;
  return <Gallery key={list.join("|")} images={list} alt={alt} {...rest} />;
}
