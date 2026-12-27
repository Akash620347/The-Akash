// Runs before first paint: the animated layout is used unless the visitor asks for less motion.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('motion');
