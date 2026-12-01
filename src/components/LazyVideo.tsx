import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type VideoHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

type LazyVideoProps = Omit<VideoHTMLAttributes<HTMLVideoElement>, "preload"> & {
  src: string;
  webmSrc?: string;
  poster?: string;
  /** Keep metadata preload for above-the-fold hero; default none. */
  eager?: boolean;
  className?: string;
};

/**
 * Play/pause via IntersectionObserver. Below-the-fold uses preload="none".
 */
const LazyVideo = forwardRef<HTMLVideoElement, LazyVideoProps>(function LazyVideo(
  {
    src,
    webmSrc,
    poster,
    eager = false,
    className,
    autoPlay,
    muted = true,
    playsInline = true,
    loop,
    ...rest
  },
  forwardedRef
) {
  const localRef = useRef<HTMLVideoElement>(null);
  useImperativeHandle(forwardedRef, () => localRef.current as HTMLVideoElement);

  useEffect(() => {
    const video = localRef.current;
    if (!video) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Begin network fetch one viewport away (preload was none)
          if (!eager && video.preload === "none") {
            video.preload = "metadata";
            video.load();
          }
          if (autoPlay !== false) {
            void video.play().catch(() => undefined);
          }
        } else {
          video.pause();
        }
      },
      { threshold: 0.15, rootMargin: "100% 0px" }
    );

    io.observe(video);
    return () => io.disconnect();
  }, [autoPlay]);

  return (
    <video
      ref={localRef}
      className={cn(className)}
      poster={poster}
      muted={muted}
      playsInline={playsInline}
      loop={loop}
      preload={eager ? "metadata" : "none"}
      {...rest}
    >
      {webmSrc ? <source src={webmSrc} type="video/webm" /> : null}
      <source src={src} type="video/mp4" />
    </video>
  );
});

export default LazyVideo;
