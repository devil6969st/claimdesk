# Product note: ClaimDesk

**Name:** _fill in_

## 1. Who I'm building for

**Neha, the policyholder, on the worst day of her month.** Her car is gone or
dented, she is standing in a car park, and she has one hand free. She does not
know which documents exist, she does not know what she will be paid, and she
does not want to fill in a long form on a phone. She wants two things: to be
told what happens next, and to not be asked for anything twice.

**The ops person working claim 200 of the day.** They are not reading a case
study; they are scanning a queue for the claim where someone is waiting on
them. They need to know, in one glance, whether the engine already decided
this, whether documents are outstanding, and what they are allowed to do next
— with a note that will still make sense to an auditor next month.

## 2. My bet

**The filing form should disappear for the claim type that scares people
most.** For theft, ClaimDesk skips the garage, estimate and documents steps
entirely and lands the customer on one screen: the payout basis, the four
documents theft actually needs, and the statement that money is released only
after we verify the FIR, both keys and the car.

A typical claim form makes a theft claim look like an accident claim with a
different dropdown. The documents are different, the payout is fixed, there is
no repair, and the honest answer to "how much will I get" is "we'll tell you
after we check". Putting all of that on one screen — instead of four — is where
you'll see the difference: choose Theft in the customer app and press
Continue.

## 3. My two screens

**Customer — filing, theft route**

```
┌─────────────────────────────────────────────┐
│  ClaimDesk            Neha ▾  Your car ▾    │
├─────────────────────────────────────────────┤
│  ①──②──────────────③                      │
│ Your car  What happened          Your payout│
│                                             │
│  Your payout                                │
│  Payout basis (IDV − ₹1,000)     ₹8,49,000  │
│  Paid only after our team verifies the theft│
│                                             │
│  Documents you have                         │
│   ☑ RC          ☑ Licence                   │
│   ☑ FIR copy    ☑ Both car keys             │
│                                             │
│  Before you submit                          │
│   ☑ The driver had a valid licence          │
│   ☑ No alcohol or drugs involved            │
│   ☑ Not used commercially                   │
│                         [ File this claim ] │
└─────────────────────────────────────────────┘
```

The single most important thing on this screen is the line under the amount:
the number is an estimate and payment follows verification.

**Ops — claim detail**

```
┌──────────────────────────────────────────────────────┐
│ CL-0117  SENIOR_REVIEW  Theft      ₹8,49,000 est.    │
│ Neha's Hyundai Venue · KA-03-NB-8801 · MP-1013       │
├────────────────────────────┬─────────────────────────┤
│ Why the engine decided     │ Policy / vehicle        │
│ R4: theft claims go to a   │ Documents checklist     │
│ senior reviewer            │ Declaration checks      │
│                            │  Licence    [Verified▾] │
│ Declaration checks         │  Alcohol    [Pending ▾] │
│  Licence    ● Verified     │  Commercial [Issue   ▾] │
│  Alcohol    ● Pending      │  note: cab sticker…     │
│  Commercial ● Issue found  │                         │
│                            │ Audit timeline          │
│ [Change status…] [Save]    │  Claim filed  · triaged │
└────────────────────────────┴─────────────────────────┘
```

The most important thing is the engine's why-line: ops should never have to
guess what the automation did or redo it by hand.

## 4. My assumptions

1. **"Login" is a demo identity, not authentication.** The brief gives no
   passwords or accounts, so the customer app asks for a first name and treats
   the same normalised name as the same customer. Labelled as a demo in the UI;
   it is not a security boundary.
2. **Every claim needs a garage, even a stolen car.** The schema and API
   require `garage_id`, so a theft claim silently stores a garage in the
   policy's city while showing no garage at all. Nothing is repaired there.
3. **The three declarations are the customer's statement, verified later by a
   human.** Triage still uses what the customer declared (the rules are written
   that way), but ops records Verified / Issue found per statement, and the
   customer sees that state on tracking. Making triage wait for a human would
   break "triaged the moment it's filed".
