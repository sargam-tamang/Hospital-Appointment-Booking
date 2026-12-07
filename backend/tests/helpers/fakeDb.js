const pending = [];

function query(result) {
  const promise = Promise.resolve(result);
  const builder = new Proxy(function chain() {}, {
    apply() {
      return builder;
    },
    get(_target, prop) {
      if (prop === "then") return promise.then.bind(promise);
      if (prop === "catch") return promise.catch.bind(promise);
      if (prop === "finally") return promise.finally.bind(promise);
      return () => builder;
    },
  });
  return builder;
}

export function resetDb() {
  pending.length = 0;
}

export function queueDb(...values) {
  pending.push(...values);
}

export function db() {
  const result = pending.length ? pending.shift() : [];
  return query(result);
}

db.raw = () => "raw-sql";
