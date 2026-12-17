import Link from "next/link"

type CandidateLinkProps = {
  id: string | number
  name: string
  className?: string
}

export function CandidateLink({
  id,
  name,
  className = "",
}: CandidateLinkProps) {
  return (
    <Link
      href={`/candidates/${id}`}
      className={`font-medium transition-colors hover:text-primary hover:underline ${className}`}
    >
      {name}
    </Link>
  )
}
