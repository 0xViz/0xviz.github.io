# Widget starter template

Use [WidgetPanel.tsx](WidgetPanel.tsx) to make a panel that displays its own instance ID. The example works in a source checkout. The hosted workspace has no step for uploading this file. For planned file import, see the [vision](../../docs/product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget).

[Setup](../../CONTRIBUTING.md#set-up) · [Widget standard](../../docs/WIDGET-STANDARD.md) · [Full guide](../../docs/WIDGET-GUIDE.md#add-a-new-widget)

## Steps

1. Copy [WidgetPanel.tsx](WidgetPanel.tsx) to `src/MyWidgetPanel.tsx` in your checkout. Leave the original template in place.
2. Rename the exported function from `WidgetPanel` to `MyWidgetPanel`. Keep its props and body for the first check. The words **Starter widget** and the instance ID will make each panel easy to identify.
3. Open [definitions.tsx](../../src/widgets/registry/definitions.tsx). Check that `my-widget` is unused and [unambiguous](../../docs/WIDGET-STANDARD.md#identity-and-instances).
4. Place the import below among the other top-level imports. Insert the object below as one element inside the existing `WIDGET_REGISTRY` array, before its closing bracket. Keep the existing entries and type declaration.

## Registry snippet

**Top of the file**

```tsx
import { MyWidgetPanel } from '@/MyWidgetPanel'
```

**Inside the array**

```tsx
{
  id: 'my-widget',
  title: 'My Widget',
  description: 'Short hint',
  component: MyWidgetPanel,
  grid: { x: 0, y: 0, w: 8, h: 8, minW: 6, minH: 6 },
  headerSettings: {
    interval: false,
    indicators: false,
  },
  stateScope: 'instance',
  data: { kind: 'none' },
},
```

The menu uses **My Widget**. The body still reads **Starter widget**. The initial grid record is 8 × 8. A fresh menu addition uses the 6 × 6 minimum because this example omits `openSize`. On narrow screens the layout can adapt.

## Check the result

In an authorized local preview, use a spare workspace. The sample needs no API keys, market feed or local backend.

| Action | Expected result |
| --- | --- |
| Choose **Add widget → My Widget** twice | Two bodies show different IDs beginning with `my-widget-`. |
| Move one panel and reload | Both panels retain their own ID and placement. |
| Close one and use **Reopen closed My Widget** | The original ID returns. The other panel stays usable. |
| Add through **Widget Button → General** | The gallery shows the generic outline until a custom preview is added. The new instance has a fresh ID. |

Replace the body once registration works. For a real contribution, follow the [completion checklist](../../docs/WIDGET-STANDARD.md#definition-of-done) and [verification guide](../../CONTRIBUTING.md#verification). Agents need an explicit request to start a server.

## When you need data

The starter declares `none` and performs no requests. Choose a [data mode](../../docs/WIDGET-STANDARD.md#data-modes), then connect the actual reader. Follow the [Stat Card walkthrough](../../docs/WIDGET-GUIDE.md#trace-a-live-widget) for shared subscriptions, history, error states and cleanup. For a local-only widget, the [countdown helper](../../src/lib/countdownPoster.ts) shows how to separate calculation from presentation.
