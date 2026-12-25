import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Mail, Send, Loader2, ExternalLink, CheckCircle2 } from 'lucide-react';
import { INDIAMART_URL, GST_NUMBER } from '@/data/company';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { catalogue } from '@/data/products';
import { useToast } from '@/hooks/use-toast';
import { scrollToSection } from '@/lib/smoothScroll';

const WEB3FORMS_ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;

const NOT_SURE = 'Not sure, need advice';

// Quote buttons link here as /contact?product=<slug>, so the form opens with that product chosen.
const productTitleFor = (slug: string | null) =>
  catalogue.flatMap((category) => category.products).find((product) => product.slug === slug)?.title ?? '';

const labelClass = 'font-barlow text-sm text-foreground';
const fieldClass = 'bg-card border-border font-barlow';

const Contact = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const productSlug = searchParams.get('product');
  const [product, setProduct] = useState(() => productTitleFor(productSlug));
  const thanksRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!productSlug) return;
    setProduct(productTitleFor(productSlug));
    setSentTo(null);
    scrollToSection('contact');
  }, [productSlug]);

  useEffect(() => {
    if (sentTo) thanksRef.current?.focus();
  }, [sentTo]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!WEB3FORMS_ACCESS_KEY) {
      toast({
        title: 'Form not configured',
        description: 'Please email sales@mechtec.in directly while the online form is being set up.',
        variant: 'destructive',
      });
      return;
    }

    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const email = formData.get('email') as string;
    const company = (formData.get('company') as string).trim();

    // Bots fill in every field, including this hidden one. Show them success and send nothing.
    if (formData.get('botcheck')) {
      setSentTo(email);
      return;
    }

    const payload = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: `Quote request: ${product}${company ? ` (${company})` : ''}`,
      from_name: 'mechtec.in enquiry',
      replyto: email,
      botcheck: false,
      name: formData.get('name') as string,
      email,
      phone: (formData.get('phone') as string) || 'Not provided',
      company: company || 'Not provided',
      product,
      capacity_or_range: (formData.get('range') as string) || 'Not provided',
      quantity: (formData.get('quantity') as string) || 'Not provided',
      required_by: (formData.get('requiredBy') as string) || 'Not provided',
      message: (formData.get('message') as string) || 'Not provided',
    };

    setLoading(true);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = (await res.json().catch(() => null)) as { success?: boolean } | null;
      if (!res.ok || !result?.success) throw new Error('Submission failed');

      form.reset();
      setProduct('');
      setSentTo(email);
    } catch {
      toast({ title: 'Error', description: 'Your request was not sent. Try again, or email sales@mechtec.in.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="relative py-14 md:py-20 overflow-hidden">
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <div className="mb-8 md:mb-10">
          <h2 className="font-display font-bold text-3xl md:text-4xl lg:text-5xl text-foreground">
            Get a quote
          </h2>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {sentTo ? (
            <div role="status" className="bg-card border border-border rounded-lg p-6 md:p-8 self-start">
              <CheckCircle2 className="w-10 h-10 text-primary" aria-hidden="true" />
              <h3 ref={thanksRef} tabIndex={-1} className="font-display font-bold text-2xl text-foreground mt-4 outline-none">
                Thanks, your quote request is sent
              </h3>
              <p className="font-barlow text-muted-foreground mt-2 leading-relaxed">
                We'll reply to <span className="text-foreground">{sentTo}</span> within one business day.
                If it doesn't arrive, check your spam folder or email us at{' '}
                <a href="mailto:sales@mechtec.in" className="text-primary hover:underline">sales@mechtec.in</a>.
              </p>
              <button
                type="button"
                onClick={() => setSentTo(null)}
                className="font-display font-semibold text-sm mt-6 px-5 py-2.5 rounded border border-border text-foreground hover:border-primary/40 transition-colors"
              >
                Send another request
              </button>
            </div>
          ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {/* Spam trap: hidden from people, but bots tick it. */}
            <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="quote-name" className={labelClass}>Name *</Label>
                <Input id="quote-name" name="name" autoComplete="name" required className={fieldClass} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-email" className={labelClass}>Work email *</Label>
                <Input id="quote-email" name="email" type="email" autoComplete="email" required className={fieldClass} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-company" className={labelClass}>Company</Label>
                <Input id="quote-company" name="company" autoComplete="organization" className={fieldClass} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-phone" className={labelClass}>Phone</Label>
                <Input id="quote-phone" name="phone" type="tel" autoComplete="tel" className={fieldClass} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-product" className={labelClass}>Product *</Label>
                <select
                  id="quote-product"
                  name="product"
                  required
                  value={product}
                  onChange={(event) => setProduct(event.target.value)}
                  className={`flex h-10 w-full rounded-md border border-input px-3 py-2 text-sm text-foreground ${fieldClass}`}
                >
                  <option value="" disabled>Select a product</option>
                  {catalogue.map((category) => (
                    <optgroup key={category.id} label={category.title}>
                      {category.products.map((product) => (
                        <option key={product.slug} value={product.title}>{product.title}</option>
                      ))}
                    </optgroup>
                  ))}
                  <option value={NOT_SURE}>{NOT_SURE}</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-range" className={labelClass}>Capacity or range</Label>
                <Input id="quote-range" name="range" placeholder="e.g. 500 Nm" className={fieldClass} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-quantity" className={labelClass}>Quantity</Label>
                <Input id="quote-quantity" name="quantity" inputMode="numeric" className={fieldClass} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-required-by" className={labelClass}>Needed by</Label>
                <Input id="quote-required-by" name="requiredBy" placeholder="e.g. within 4 weeks" className={fieldClass} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="quote-message" className={labelClass}>Application details</Label>
              <Textarea id="quote-message" name="message" rows={4} className={`${fieldClass} resize-none`} />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="font-display font-semibold flex items-center gap-2 px-7 py-3 rounded bg-secondary text-secondary-foreground hover:brightness-110 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {loading ? 'Sending...' : 'Get a quote'}
            </button>
          </form>
          )}

          {/* Info */}
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-lg p-6 space-y-5">
              <h3 className="font-display font-bold text-xl text-foreground">Mechatronics Technology</h3>
              <p className="font-barlow text-sm text-muted-foreground">
                Wholesale distributor & trader of precision sensing and measurement instruments for Indian industry.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-barlow text-sm text-foreground">Kolhapur, Maharashtra</div>
                    <div className="font-barlow text-xs text-muted-foreground">India</div>
                  </div>
                </div>

                <a href="mailto:info@mechtec.in" className="flex items-center gap-3 group">
                  <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Mail className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-barlow text-sm text-foreground">info@mechtec.in</div>
                    <div className="font-barlow text-xs text-muted-foreground">Email us</div>
                  </div>
                </a>

                <a href="mailto:sales@mechtec.in" className="flex items-center gap-3 group">
                  <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Mail className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-barlow text-sm text-foreground">sales@mechtec.in</div>
                    <div className="font-barlow text-xs text-muted-foreground">Sales enquiries</div>
                  </div>
                </a>

                <a href={INDIAMART_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 group">
                  <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <ExternalLink className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-barlow text-sm text-foreground">IndiaMART</div>
                    <div className="font-barlow text-xs text-muted-foreground">View our company page</div>
                  </div>
                </a>

                <p className="font-barlow text-xs text-muted-foreground pt-1">GST: {GST_NUMBER}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
