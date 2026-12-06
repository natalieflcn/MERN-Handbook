import type { FlashcardSet, Subject } from "../types";

// Placeholder content for building the Study pages before the backend exists.
// Edit freely: the pages read everything from here. Keep each set at 25 cards
// or fewer.

export const SUBJECTS: Subject[] = [
  {
    id: "javascript",
    name: "JavaScript",
    description: "The language itself: scope, closures, and asynchronous code.",
    sets: [
      {
        id: "js-scope",
        title: "Variables & Scope",
        description: "var, let and const, hoisting, and how scope is resolved.",
        cards: [
          {
            id: "js-scope-1",
            question: "What are the differences between var, let and const?",
            answer:
              "var is function-scoped and can be redeclared. let and const are block-scoped and can't be redeclared in the same scope. const can't be reassigned, but an object or array it holds can still be changed.",
          },
          {
            id: "js-scope-2",
            question: "What is hoisting?",
            answer:
              "Declarations are processed before code runs, so they exist from the top of their scope. var is initialized to undefined, function declarations are fully usable, and let/const exist but can't be read until their declaration line (the temporal dead zone).",
          },
          {
            id: "js-scope-3",
            question: "What is the temporal dead zone?",
            answer:
              "The stretch of a block between its start and a let/const declaration. Reading the variable there throws a ReferenceError instead of returning undefined.",
          },
          {
            id: "js-scope-4",
            question: "How does JavaScript look up a variable's value?",
            answer:
              "Through the scope chain: it checks the current scope, then each enclosing scope outward, up to the global scope. Scope is lexical, so it depends on where the code is written, not where it's called from.",
          },
          {
            id: "js-scope-5",
            question: "What is the difference between == and ===?",
            answer:
              "=== compares value and type with no conversion. == converts the operands to a common type first, which leads to surprises like 0 == '' being true. Prefer ===.",
          },
        ],
      },
      {
        id: "js-closures",
        title: "Closures",
        description: "Functions that remember where they were created.",
        cards: [
          {
            id: "js-closures-1",
            question: "What is a closure?",
            answer:
              "A function bundled with the variables of the scope it was created in. It can keep reading and updating those variables even after the outer function has returned.",
          },
          {
            id: "js-closures-2",
            question: "Give a practical use of closures.",
            answer:
              "Private state: a counter factory returns functions that update a count variable nobody else can reach. Closures also power callbacks, event handlers, memoization and partial application.",
          },
          {
            id: "js-closures-3",
            question:
              "Why does a for loop with var and setTimeout log the same number every time?",
            answer:
              "var creates one variable for the whole loop, and every callback closes over that same variable, which holds its final value by the time they run. let creates a new binding per iteration, so each callback sees its own value.",
          },
          {
            id: "js-closures-4",
            question: "How can closures cause memory leaks?",
            answer:
              "A closure keeps everything it references alive. A long-lived closure (a global event listener, a cache) that captures large objects stops them from being garbage-collected until the closure itself is released.",
          },
        ],
      },
      {
        id: "js-async",
        title: "Promises & Async",
        description: "Promises, async/await, and error handling.",
        cards: [
          {
            id: "js-async-1",
            question: "What is a Promise?",
            answer:
              "An object representing a value that will be available later. It is pending, then either fulfilled with a value or rejected with an error, and it settles only once.",
          },
          {
            id: "js-async-2",
            question: "What does async/await do?",
            answer:
              "It's syntax over Promises. An async function always returns a Promise, and await pauses that function (not the thread) until a Promise settles, so asynchronous code reads top to bottom.",
          },
          {
            id: "js-async-3",
            question: "What is the difference between Promise.all and Promise.allSettled?",
            answer:
              "Promise.all rejects as soon as any Promise rejects. Promise.allSettled waits for every Promise and reports each result as fulfilled or rejected, so one failure doesn't hide the others.",
          },
          {
            id: "js-async-4",
            question: "How do you handle errors with async/await?",
            answer:
              "Wrap the awaited calls in try/catch (with finally for cleanup). A rejected Promise that is awaited throws at the await, so the catch block receives the rejection reason.",
          },
          {
            id: "js-async-5",
            question: "Why can't you use await inside forEach to run tasks in order?",
            answer:
              "forEach ignores the Promises its callback returns, so it starts every task and returns immediately. Use a for...of loop to run them one after another, or Promise.all to run them in parallel.",
          },
        ],
      },
    ],
  },
  {
    id: "react",
    name: "React.js",
    description: "Components, hooks, and how React decides what to render.",
    sets: [
      {
        id: "react-hooks",
        title: "Hooks",
        description: "useState, useEffect, and the rules every hook follows.",
        cards: [
          {
            id: "react-hooks-1",
            question: "Why must hooks be called in the same order on every render?",
            answer:
              "React matches each hook call to its stored state by position, not by name. Calling hooks inside conditions or loops can shift that order, so a hook would read another hook's state.",
          },
          {
            id: "react-hooks-2",
            question: "When does a useEffect run?",
            answer:
              "After React commits the render to the screen. With no dependency array it runs after every render, with [] only after the first, and otherwise whenever a dependency changes. Its cleanup runs before the next run and on unmount.",
          },
          {
            id: "react-hooks-3",
            question: "Why use the updater form setCount(c => c + 1)?",
            answer:
              "State updates are batched, and the count in your closure may be stale. The updater receives the latest pending value, so several updates in a row each build on the previous one.",
          },
          {
            id: "react-hooks-4",
            question: "What is the difference between useMemo and useCallback?",
            answer:
              "useMemo caches the result of a calculation; useCallback caches the function itself. Both recompute only when their dependencies change, and both only matter when something relies on the reference staying the same.",
          },
          {
            id: "react-hooks-5",
            question: "When would you use useRef instead of useState?",
            answer:
              "For a value that must persist between renders but shouldn't trigger a re-render when it changes, such as a DOM node, a timer id, or the previous value of a prop.",
          },
          {
            id: "react-hooks-6",
            question: "What is a custom hook?",
            answer:
              "A function whose name starts with use and that calls other hooks. It lets components share stateful logic; each component that calls it gets its own independent state.",
          },
        ],
      },
      {
        id: "react-rendering",
        title: "Rendering",
        description: "What triggers a render and how React updates the page.",
        cards: [
          {
            id: "react-rendering-1",
            question: "What causes a component to re-render?",
            answer:
              "Its state changes, its parent re-renders, or a context it reads changes. New props alone don't cause it; they arrive because the parent re-rendered.",
          },
          {
            id: "react-rendering-2",
            question: "Why do list items need a key?",
            answer:
              "Keys tell React which item is which between renders, so it can keep each item's state and DOM node when the list is reordered, inserted into or filtered. Use a stable id, not the array index.",
          },
          {
            id: "react-rendering-3",
            question: "What is reconciliation?",
            answer:
              "React compares the new element tree with the previous one and works out the smallest set of DOM changes. Elements of a different type are replaced; elements of the same type are updated in place.",
          },
          {
            id: "react-rendering-4",
            question: "What is the difference between controlled and uncontrolled inputs?",
            answer:
              "A controlled input's value comes from React state and changes through onChange. An uncontrolled input keeps its own value in the DOM, and you read it with a ref when you need it.",
          },
        ],
      },
    ],
  },
  {
    id: "nodejs",
    name: "Node.js",
    description: "The runtime behind the backend: the event loop and modules.",
    sets: [
      {
        id: "node-event-loop",
        title: "Event Loop",
        description: "How Node.js runs asynchronous work on one thread.",
        cards: [
          {
            id: "node-event-loop-1",
            question: "What does the event loop do?",
            answer:
              "It lets one JavaScript thread handle many operations. Slow work (files, network, timers) is handed off, and when it finishes its callback is queued; the loop runs queued callbacks whenever the call stack is empty.",
          },
          {
            id: "node-event-loop-2",
            question: "What is the difference between microtasks and macrotasks?",
            answer:
              "Microtasks (Promise callbacks, queueMicrotask) run as soon as the current code finishes, before anything else. Macrotasks (setTimeout, I/O callbacks) run one per loop turn, after the microtask queue is empty.",
          },
          {
            id: "node-event-loop-3",
            question: "Why is blocking the event loop a problem?",
            answer:
              "While synchronous code runs, nothing else can: no requests are served and no callbacks fire. Long CPU work should be split up or moved to a worker thread.",
          },
          {
            id: "node-event-loop-4",
            question: "In what order do setTimeout(fn, 0), a resolved Promise's then, and synchronous code run?",
            answer:
              "Synchronous code first, then the Promise callback (a microtask), then the setTimeout callback (a macrotask on a later loop turn).",
          },
        ],
      },
    ],
  },
  {
    id: "sql",
    name: "SQL",
    description: "Querying relational data with PostgreSQL.",
    sets: [
      {
        id: "sql-joins",
        title: "Joins",
        description: "Combining rows from more than one table.",
        cards: [
          {
            id: "sql-joins-1",
            question: "What is the difference between INNER JOIN and LEFT JOIN?",
            answer:
              "INNER JOIN keeps only rows with a match in both tables. LEFT JOIN keeps every row from the left table and fills the right table's columns with NULL where there's no match.",
          },
          {
            id: "sql-joins-2",
            question: "How do you find rows in one table with no match in another?",
            answer:
              "LEFT JOIN the second table and keep rows where its key IS NULL, or use WHERE NOT EXISTS with a subquery.",
          },
          {
            id: "sql-joins-3",
            question: "What is the difference between WHERE and HAVING?",
            answer:
              "WHERE filters rows before grouping. HAVING filters groups after GROUP BY, so it can use aggregates like COUNT(*) > 3.",
          },
          {
            id: "sql-joins-4",
            question: "Why use parameterized queries?",
            answer:
              "Values are sent separately from the SQL text, so user input can never be run as SQL. That prevents SQL injection, and the database can also reuse the query plan.",
          },
        ],
      },
    ],
  },
];

export function countCards(subject: Subject): number {
  return subject.sets.reduce((sum, set) => sum + set.cards.length, 0);
}

// Looks a set up by id, along with the subject it belongs to.
export function findSet(
  setId: string,
): { subject: Subject; set: FlashcardSet } | null {
  for (const subject of SUBJECTS) {
    const set = subject.sets.find((s) => s.id === setId);
    if (set) return { subject, set };
  }
  return null;
}
