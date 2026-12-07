import { FiCheck } from "react-icons/fi";

interface CheckListProps {
  items: string[];
}

function CheckList({ items }: CheckListProps) {
  return (
    <ul className="mt-6 flex flex-col gap-2.5 text-light-200">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <FiCheck
            aria-hidden="true"
            className="mt-1 size-5 flex-none text-green-100"
            strokeWidth={2.5}
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default CheckList;
