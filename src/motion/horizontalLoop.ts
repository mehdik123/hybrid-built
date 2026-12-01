import { gsap, Draggable, InertiaPlugin } from "@/lib/gsap";

type LoopConfig = {
  speed?: number;
  paused?: boolean;
  repeat?: number;
  reversed?: boolean;
  paddingRight?: number | string;
  draggable?: boolean;
  center?: boolean;
  snap?: number | false;
  onChange?: (element: HTMLElement, index: number) => void;
  onPress?: () => void;
  onRelease?: () => void;
  onThrowComplete?: () => void;
};

export type HorizontalLoopTimeline = gsap.core.Timeline & {
  next: (vars?: gsap.TweenVars) => gsap.core.Tween;
  previous: (vars?: gsap.TweenVars) => gsap.core.Tween;
  toIndex: (index: number, vars?: gsap.TweenVars) => gsap.core.Tween;
  current: () => number;
  times: number[];
  closestIndex: (setCurrent?: boolean) => number;
  draggable?: InstanceType<typeof Draggable>;
};

/** Official-style GSAP horizontalLoop helper (GreenSock docs). */
export function horizontalLoop(
  items: gsap.DOMTarget,
  config: LoopConfig = {}
): HorizontalLoopTimeline {
  const elements = gsap.utils.toArray(items) as HTMLElement[];
  config = config || {};
  gsap.registerPlugin(Draggable, InertiaPlugin);

  const onChange = config.onChange;
  let lastIndex = 0;
  let curIndex = 0;
  let indexIsDirty = false;

  const tl = gsap.timeline({
    repeat: config.repeat,
    paused: config.paused,
    defaults: { ease: "none" },
    onReverseComplete: () => {
      tl.totalTime(tl.rawTime() + tl.duration() * 100);
    },
    onUpdate:
      onChange &&
      (() => {
        const i = closestIndex();
        if (lastIndex !== i) {
          lastIndex = i;
          onChange(elements[i], i);
        }
      }),
  }) as HorizontalLoopTimeline;

  const length = elements.length;
  const startX = elements[0].offsetLeft;
  const times: number[] = [];
  const widths: number[] = [];
  const xPercents: number[] = [];
  const pixelsPerSecond = (config.speed || 1) * 100;
  const snap =
    config.snap === false ? (v: number) => v : gsap.utils.snap((config.snap as number) || 1);
  const paddingRight = parseFloat(String(config.paddingRight || 0)) || 0;

  const populateWidths = () => {
    elements.forEach((el, i) => {
      widths[i] = parseFloat(gsap.getProperty(el, "width", "px") as string);
      xPercents[i] = snap(
        (parseFloat(gsap.getProperty(el, "x", "px") as string) / widths[i]) * 100 +
          (gsap.getProperty(el, "xPercent") as number)
      );
    });
    gsap.set(elements, { xPercent: (i: number) => xPercents[i] });
  };

  gsap.set(elements, { x: 0 });
  populateWidths();

  const getTotalWidth = () =>
    elements[length - 1].offsetLeft +
    (xPercents[length - 1] / 100) * widths[length - 1] -
    startX +
    elements[length - 1].offsetWidth * (gsap.getProperty(elements[length - 1], "scaleX") as number) +
    paddingRight;

  let totalWidth = getTotalWidth();

  const populateTimeline = () => {
    tl.clear();
    for (let i = 0; i < length; i++) {
      const item = elements[i];
      const curX = (xPercents[i] / 100) * widths[i];
      const distanceToStart = item.offsetLeft + curX - startX;
      const distanceToLoop =
        distanceToStart + widths[i] * (gsap.getProperty(item, "scaleX") as number);
      tl.to(
        item,
        {
          xPercent: snap(((curX - distanceToLoop) / widths[i]) * 100),
          duration: distanceToLoop / pixelsPerSecond,
        },
        0
      )
        .fromTo(
          item,
          { xPercent: snap(((curX - distanceToLoop + totalWidth) / widths[i]) * 100) },
          {
            xPercent: xPercents[i],
            duration: (curX - distanceToLoop + totalWidth - curX) / pixelsPerSecond,
            immediateRender: false,
          },
          distanceToLoop / pixelsPerSecond
        )
        .add("label" + i, distanceToStart / pixelsPerSecond);
      times[i] = distanceToStart / pixelsPerSecond;
    }
  };

  const closestIndex = (setCurrent = false) => {
    const index = getClosest(times, tl.time(), tl.duration());
    if (setCurrent) {
      curIndex = index;
      indexIsDirty = false;
    }
    return index;
  };

  populateTimeline();

  const toIndex = (index: number, vars: gsap.TweenVars = {}) => {
    if (Math.abs(index - curIndex) > length / 2) {
      index += index > curIndex ? -length : length;
    }
    const newIndex = gsap.utils.wrap(0, length, index);
    let time = times[newIndex];
    if (time > tl.time() !== index > curIndex && index !== curIndex) {
      time += tl.duration() * (index > curIndex ? 1 : -1);
    }
    if (time < 0 || time > tl.duration()) {
      vars.modifiers = { time: gsap.utils.wrap(0, tl.duration()) };
    }
    curIndex = newIndex;
    vars.overwrite = true;
    return tl.tweenTo(time, vars);
  };

  tl.next = (vars) => toIndex(tl.current() + 1, vars);
  tl.previous = (vars) => toIndex(tl.current() - 1, vars);
  tl.current = () => (indexIsDirty ? closestIndex(true) : curIndex);
  tl.toIndex = (index, vars) => toIndex(index, vars);
  tl.closestIndex = closestIndex;
  tl.times = times;
  tl.progress(1, true).progress(0, true);

  if (config.reversed) {
    tl.vars.onReverseComplete?.();
    tl.reverse();
  }

  if (config.draggable) {
    const proxy = document.createElement("div");
    const wrap = gsap.utils.wrap(0, 1);
    let ratio = 1;
    let startProgress = 0;

    const syncIndex = () => {
      indexIsDirty = true;
      closestIndex(true);
      onChange?.(elements[curIndex], curIndex);
    };

    const [draggable] = Draggable.create(proxy, {
      trigger: elements[0].parentNode as Element,
      type: "x",
      inertia: true,
      allowNativeTouchScrolling: true,
      lockAxis: true,
      onPressInit() {
        gsap.killTweensOf(tl);
        tl.pause();
        startProgress = tl.progress();
        populateWidths();
        totalWidth = getTotalWidth();
        ratio = 1 / totalWidth;
        gsap.set(proxy, { x: startProgress / -ratio });
        config.onPress?.();
      },
      onDrag() {
        tl.progress(wrap(startProgress + ((this.startX as number) - (this.x as number)) * ratio));
      },
      onThrowUpdate() {
        tl.progress(wrap(startProgress + ((this.startX as number) - (this.x as number)) * ratio));
      },
      snap(value: number) {
        const time = gsap.utils.wrap(0, tl.duration())(-(value * ratio) * tl.duration());
        const snapTime = times[getClosest(times, time, tl.duration())];
        return (snapTime / tl.duration()) / -ratio;
      },
      onRelease() {
        syncIndex();
        config.onRelease?.();
      },
      onThrowComplete() {
        syncIndex();
        config.onThrowComplete?.();
      },
    });
    tl.draggable = draggable;
  }

  const onResize = () => {
    const progress = tl.progress();
    populateWidths();
    totalWidth = getTotalWidth();
    populateTimeline();
    tl.progress(progress, true);
  };
  window.addEventListener("resize", onResize);

  const kill = tl.kill.bind(tl);
  tl.kill = ((...args: unknown[]) => {
    window.removeEventListener("resize", onResize);
    return kill(...(args as []));
  }) as typeof tl.kill;

  return tl;
}

function getClosest(values: number[], value: number, wrap: number) {
  let i = values.length;
  let closest = 1e10;
  let index = 0;
  while (i--) {
    let d = Math.abs(values[i] - value);
    if (d > wrap / 2) d = wrap - d;
    if (d < closest) {
      closest = d;
      index = i;
    }
  }
  return index;
}
