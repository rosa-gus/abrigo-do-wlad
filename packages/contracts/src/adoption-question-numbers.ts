export function numberAdoptionQuestions(
  steps: readonly { schema: { shape: object } }[],
  parents: Readonly<Partial<Record<string, string>>>,
): Readonly<Partial<Record<string, string>>> {
  const numbers = new Map<string, string>();

  steps.forEach(({ schema }, index) => {
    const fields = new Set(Object.keys(schema.shape));
    const roots = new Set<string>();
    const children = new Map<string, string[]>();

    for (const name of fields) {
      const parent = parents[name];
      if (!parent) {
        roots.add(name);
        continue;
      }

      const siblings = children.get(parent) ?? [];
      siblings.push(name);
      children.set(parent, siblings);
      // A heading without its own answer is placed at the first child.
      if (!fields.has(parent)) roots.add(parent);
    }

    function numberSiblings(siblings: Iterable<string>, prefix: string) {
      let position = 0;
      for (const name of siblings) {
        const number = `${prefix}.${++position}`;
        numbers.set(name, number);
        const nested = children.get(name);
        if (nested) numberSiblings(nested, number);
      }
    }

    numberSiblings(roots, String(index + 1));
  });

  return Object.fromEntries(numbers);
}
