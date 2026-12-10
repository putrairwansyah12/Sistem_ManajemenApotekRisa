export const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.14,
      ease: "easeOut",
    },
  },
};

export const itemVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.16,
      ease: "easeOut",
    },
  },
};

export const cardHoverProps = {
  whileHover: { y: -2, transition: { duration: 0.15, ease: "easeOut" } },
};

export const sidebarPillTransition = {
  type: "spring",
  stiffness: 460,
  damping: 34,
  mass: 0.8,
};

export const sidebarItemTransition = {
  type: "spring",
  stiffness: 520,
  damping: 30,
};
