import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as patientPortalApi from '../../api/patientPortal';
import type { PatientCatalogItem, PatientProduct } from '../../api/patientPortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate } from '../../utils/format';
import { addPatientCartItem } from '../../utils/patientCart';
import { ApiClientError } from '../../api/client';

export const PatientProductsPage: React.FC = () => {
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<PatientCatalogItem[]>([]);
  const [products, setProducts] = useState<PatientProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [catalogRes, productsRes] = await Promise.all([
          patientPortalApi.fetchPatientCatalog(),
          patientPortalApi.fetchPatientProducts(),
        ]);
        if (!cancelled) {
          setCatalog(catalogRes.data);
          setProducts(productsRes.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load products');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const addToCart = (item: PatientCatalogItem) => {
    addPatientCartItem({
      productId: item.productId,
      name: item.name,
      plan: 'monthly',
      quantity: 1,
      unitPrice: item.monthlyPrice,
    });
    setNotice(`${item.name} added to your cart.`);
  };

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Create an account first, then buy treatments from this catalog.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/patient/checkout')}>
          Checkout
        </Button>
      </div>

      {notice && <p className="text-sm text-[var(--status-success)]">{notice}</p>}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : error ? (
        <Card>
          <p className="text-sm text-[var(--status-danger)]">{error}</p>
        </Card>
      ) : (
        <>
          <div>
            <h2 className="mb-3 text-base font-semibold">Shop treatments</h2>
            {catalog.length === 0 ? (
              <Card>
                <p className="text-sm text-[var(--muted)]">No treatments are available to buy yet.</p>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {catalog.map((item) => (
                  <Card key={item.productId} className="space-y-3">
                    <div>
                      <h3 className="text-base font-semibold">{item.name}</h3>
                      <p className="text-xs text-[var(--muted)]">
                        {item.category} · {item.pharmacyName}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium tabular-nums">
                        {formatCurrency(item.monthlyPrice)} / month
                      </div>
                      <Button size="sm" onClick={() => addToCart(item)}>
                        Add to cart
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-base font-semibold">Previously ordered</h2>
            {products.length === 0 ? (
              <Card>
                <p className="text-sm text-[var(--muted)]">No previous orders yet.</p>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {products.map((product) => (
                  <Card key={product.productId} className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold">{product.name}</h3>
                        <p className="text-xs text-[var(--muted)]">
                          {product.category} · {product.pharmacyName}
                        </p>
                      </div>
                      <Badge variant={getStatusBadgeVariant(product.lastStatus)}>{product.lastStatus}</Badge>
                    </div>
                    <button
                      type="button"
                      className="text-sm text-[#B8741A] hover:underline"
                      onClick={() => navigate('/patient/orders')}
                    >
                      Last ordered {formatDate(product.lastOrderAt)}
                    </button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </PageTransition>
  );
};
