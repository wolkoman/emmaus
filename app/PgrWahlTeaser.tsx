import { ELECTION_DAY } from "@/app/pgr-wahl/content";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { PiArrowRightBold } from "react-icons/pi";

/** Homepage card that points to /pgr-wahl. */
export function PgrWahlTeaser() {
  return (
    <Card
      variant="emmaus"
      className="py-6 text-base *:data-slot:px-6 lg:text-lg"
    >
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          Pfarrgemeinderatswahl am {ELECTION_DAY}
        </CardTitle>
      </CardHeader>
      <CardContent>
        Wir wählen den neuen Pfarrgemeinderat. Sie können Kandidatinnen und
        Kandidaten vorschlagen und sich zur Briefwahl anmelden.
      </CardContent>
      <CardFooter className="justify-end">
        <Link href="/pgr-wahl">
          <Button>
            Alle Infos zur Wahl <PiArrowRightBold />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
