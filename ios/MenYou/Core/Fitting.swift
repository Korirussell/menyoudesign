extension String {
    func fitting(_ longest: Int) -> String {
        var short = self
        while short.utf16.count > longest { short.removeLast() }
        return short
    }
}
