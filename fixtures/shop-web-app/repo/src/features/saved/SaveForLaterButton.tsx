import type { Product } from '../../api/types';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { Button } from '../../components/Button';
import { toDollars } from '../../utils/legacyFormat';
import { useSavedItems } from './SavedItemsContext';

export function SaveForLaterButton({ product }: { product: Product }) {
  const { isSaved, save, remove } = useSavedItems();
  const { track } = useAnalytics();
  const saved = isSaved(product.id);
  return (
    <Button
      aria-pressed={saved}
      onClick={() => {
        if (saved) {
          remove(product.id);
        } else {
          save({ productId: product.id, name: product.name, price: product.price });
          track({ name: 'product_saved', productId: product.id, price: toDollars(product.price) });
        }
      }}
    >
      {saved ? 'Saved' : 'Save for later'}
    </Button>
  );
}
