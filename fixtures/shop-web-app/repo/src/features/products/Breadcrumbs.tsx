import { Link } from 'react-router';

interface BreadcrumbsProps {
  categoryName?: string;
  current: string;
}

export function Breadcrumbs({ categoryName, current }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        <li>
          <Link to="/products">Products</Link>
        </li>
        {categoryName && <li>{categoryName}</li>}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
