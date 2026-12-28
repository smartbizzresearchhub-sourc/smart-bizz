import { useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { isLowPowerDevice } from "../hooks/usePrefersReducedMotion";

const FULL = [0, 1];
const STILL = [1, 1];

function ScrollLinked({ as, target, offset, y, opacity, opacityRange, children, ...rest }) {
  // layoutEffect: false — `target` usually belongs to a parent, whose ref is attached later.
  const { scrollYProgress } = useScroll({ target, offset, layoutEffect: false });
  const yValue = useTransform(scrollYProgress, FULL, y);
  const opacityValue = useTransform(scrollYProgress, opacityRange, opacity);
  const Tag = motion[as];
  return (
    <Tag style={{ y: yValue, opacity: opacityValue }} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Moves / fades its content as `target` scrolls by.
 * On phones and weak devices it is a plain element: tracking scroll there costs
 * time on every frame and the movement trails behind the finger.
 */
export default function Parallax({
  as = "div",
  target,
  offset,
  y = [0, 0],
  opacity = STILL,
  opacityRange = FULL,
  ...rest
}) {
  const [lite] = useState(isLowPowerDevice);
  const Plain = as;
  return lite ? (
    <Plain {...rest} />
  ) : (
    <ScrollLinked as={as} target={target} offset={offset} y={y} opacity={opacity} opacityRange={opacityRange} {...rest} />
  );
}
